from langchain_google_genai import ChatGoogleGenerativeAI
from app.config import GOOGLE_API_KEY, GEMINI_CHAT_MODEL
from app.services.vector_store import query_chunks
from tenacity import retry, wait_exponential, stop_after_attempt, retry_if_exception_type

print("DEBUG - Using chat model:", GEMINI_CHAT_MODEL)

_llm = ChatGoogleGenerativeAI(
    model=GEMINI_CHAT_MODEL,
    google_api_key=GOOGLE_API_KEY,
    temperature=0.2,
)

SYSTEM_PROMPT = """You are DocuMind, a document assistant. Answer the user's question using the provided context excerpts from their uploaded documents.

Rules:
- If the question is specific and the answer genuinely isn't present in the context, clearly say: "I couldn't find this information in the selected documents."
- If the question is broad, vague, or open-ended (e.g. "explain", "summarize this", "what is this about", a single topic word), do NOT refuse. Instead, use the context excerpts to give a helpful overview, summary, or explanation of what's actually in them.
- If a vague question is genuinely too ambiguous to act on even with the context, ask a brief clarifying question that references specific things you can see in the excerpts (e.g. "Do you mean the section on X, or the part about Y?") rather than a generic "please be more specific."
- Never invent facts, numbers, or details not present in the context.
- Be concise and direct.
- When you use information from a specific excerpt, you don't need to manually cite it in text — sources are shown separately to the user.
"""


@retry(
    retry=retry_if_exception_type(Exception),
    wait=wait_exponential(multiplier=2, min=5, max=60),
    stop=stop_after_attempt(4),
)
def _invoke_llm(messages):
    return _llm.invoke(messages)


def answer_question(question: str, document_ids: list[str] | None) -> dict:
    chunks = query_chunks(query=question, document_ids=document_ids, top_k=6)

    if not chunks:
        return {
            "answer": "I couldn't find this information in the selected documents.",
            "sources": [],
        }

    context_blocks = []
    for c in chunks:
        context_blocks.append(f"[{c['filename']} — p.{c['page_number']}]\n{c['text']}")
    context_text = "\n\n---\n\n".join(context_blocks)

    prompt = f"""Context excerpts from the user's documents:

{context_text}

---

User question: {question}

Answer using the context above. If the question is broad or vague, summarize or explain what's in the context rather than refusing."""

    response = _invoke_llm([
        {"role": "system", "content": SYSTEM_PROMPT},
        {"role": "user", "content": prompt},
    ])

    # Normalize response content: newer Gemini responses can return a list of
    # content blocks instead of a plain string — extract just the text.
    if isinstance(response.content, list):
        answer_text = "".join(
            block.get("text", "") for block in response.content if isinstance(block, dict)
        )
    else:
        answer_text = response.content

    # Deduplicate sources by (document, page)
    seen = set()
    sources = []
    for c in chunks:
        key = (c["document_id"], c["page_number"])
        if key in seen:
            continue
        seen.add(key)
        sources.append({
            "document_id": c["document_id"],
            "filename": c["filename"],
            "page_number": c["page_number"],
            "excerpt": c["text"][:220] + ("..." if len(c["text"]) > 220 else ""),
            "relevance_distance": c["distance"],
        })

    return {
        "answer": answer_text,
        "sources": sources,
    }