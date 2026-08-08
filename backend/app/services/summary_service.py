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

MAP_CHUNK_CHAR_LIMIT = 12000  # roughly one map-reduce batch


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


def _batch_chunks(chunks: list[dict]) -> list[str]:
    """Groups chunk texts into batches under the char limit, preserving page labels."""
    batches = []
    current = ""
    for c in chunks:
        piece = f"[p.{c['page_number']}] {c['text']}\n\n"
        if len(current) + len(piece) > MAP_CHUNK_CHAR_LIMIT and current:
            batches.append(current)
            current = piece
        else:
            current += piece
    if current:
        batches.append(current)
    return batches


def _map_summarize(batch_text: str) -> str:
    """Summarizes one batch of the document into concise bullet notes, keeping page refs."""
    prompt = f"""Summarize the following excerpt from a document into concise bullet points.
Keep any page references like [p.N] attached to the relevant point.

Excerpt:
{batch_text}

Bullet point summary:"""
    response = _invoke([{"role": "user", "content": prompt}])
    return _extract_text(response)


def summarize_document(document_id: str, filename: str) -> dict:
    chunks = get_all_chunks_for_document(document_id)
    if not chunks:
        raise ValueError("No indexed content found for this document.")

    batches = _batch_chunks(chunks)

    if len(batches) == 1:
        combined_notes = _map_summarize(batches[0])
    else:
        partial_summaries = [_map_summarize(b) for b in batches]
        combined_notes = "\n\n".join(partial_summaries)

    reduce_prompt = f"""Based on these notes extracted from the document "{filename}", produce a structured summary.
Respond with ONLY valid JSON, no markdown fences, no extra text, in exactly this shape:

{{
  "executive_overview": "2-4 sentence high-level overview",
  "main_topics": ["topic 1", "topic 2", "..."],
  "key_points": ["key point 1", "key point 2", "..."],
  "page_citations": [{{"page_number": 1, "label": "short label"}}]
}}

Notes:
{combined_notes}

JSON:"""

    response = _invoke([{"role": "user", "content": reduce_prompt}])
    raw = _extract_text(response).strip()

    # Strip accidental markdown fences if the model adds them anyway
    if raw.startswith("```"):
        raw = raw.strip("`")
        if raw.lower().startswith("json"):
            raw = raw[4:]
        raw = raw.strip()

    try:
        parsed = json.loads(raw)
    except json.JSONDecodeError:
        # Fallback: return the raw notes as the overview rather than failing outright
        parsed = {
            "executive_overview": combined_notes[:800],
            "main_topics": [],
            "key_points": [],
            "page_citations": [],
        }

    parsed.setdefault("main_topics", [])
    parsed.setdefault("key_points", [])
    parsed.setdefault("page_citations", [])
    return parsed