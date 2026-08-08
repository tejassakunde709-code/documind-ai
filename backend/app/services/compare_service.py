import json
from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import GOOGLE_API_KEY, GEMINI_CHAT_MODEL
from app.services.vector_store import get_all_chunks_for_document
from tenacity import retry, wait_exponential, stop_after_attempt, retry_if_exception_type

_llm = ChatGoogleGenerativeAI(
    model=GEMINI_CHAT_MODEL,
    google_api_key=GOOGLE_API_KEY,
    temperature=0.2,
    timeout=60,
)

CHAR_LIMIT_PER_DOC = 15000


@retry(
    retry=retry_if_exception_type(Exception),
    wait=wait_exponential(multiplier=2, min=5, max=60),
    stop=stop_after_attempt(4),
)
def _invoke(messages):
    return _llm.invoke(messages)


def _extract_text(response) -> str:
    if isinstance(response.content, list):
        return "".join(b.get("text", "") for b in response.content if isinstance(b, dict))
    return response.content


def _build_context(chunks: list[dict], char_limit: int) -> str:
    text = ""
    for c in chunks:
        piece = f"[p.{c['page_number']}] {c['text']}\n\n"
        if len(text) + len(piece) > char_limit:
            break
        text += piece
    return text


def compare_documents(doc_id_a: str, filename_a: str, doc_id_b: str, filename_b: str) -> dict:
    chunks_a = get_all_chunks_for_document(doc_id_a)
    chunks_b = get_all_chunks_for_document(doc_id_b)

    if not chunks_a or not chunks_b:
        raise ValueError("One or both documents have no indexed content.")

    context_a = _build_context(chunks_a, CHAR_LIMIT_PER_DOC)
    context_b = _build_context(chunks_b, CHAR_LIMIT_PER_DOC)

    prompt = f"""Compare these two documents and identify similarities, differences, contradictions, and structural notes.
Ground every point in the actual text below and cite the page number where it comes from.
If a topic appears in only one document, say so clearly rather than inventing content for the other.

Respond with ONLY valid JSON, no markdown fences, no extra text, in exactly this shape:

{{
  "rows": [
    {{"category": "similarity", "doc_a_text": "...", "doc_a_page": 1, "doc_b_text": "...", "doc_b_page": 2}},
    {{"category": "difference", "doc_a_text": "...", "doc_a_page": 1, "doc_b_text": "...", "doc_b_page": 2}},
    {{"category": "contradiction", "doc_a_text": "...", "doc_a_page": 1, "doc_b_text": "...", "doc_b_page": 2}},
    {{"category": "structural", "doc_a_text": "...", "doc_b_text": "..."}}
  ]
}}

Include at least one row per category if the content supports it. Omit doc_a_page/doc_b_page if not applicable.

Document A ("{filename_a}"):
{context_a}

Document B ("{filename_b}"):
{context_b}

JSON:"""

    response = _invoke([{"role": "user", "content": prompt}])
    raw = _extract_text(response).strip()

    if raw.startswith("```"):
        raw = raw.strip("`")
        if raw.lower().startswith("json"):
            raw = raw[4:]
        raw = raw.strip()

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        parsed = {"rows": []}

    rows = parsed.get("rows", [])
    contradiction_count = sum(1 for r in rows if r.get("category") == "contradiction")
    difference_count = sum(1 for r in rows if r.get("category") == "difference")

    return {
        "doc_a_filename": filename_a,
        "doc_b_filename": filename_b,
        "rows": rows,
        "contradiction_count": contradiction_count,
        "difference_count": difference_count,
    }