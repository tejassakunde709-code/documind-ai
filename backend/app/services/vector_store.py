import time
import chromadb
from langchain_google_genai import GoogleGenerativeAIEmbeddings
from tenacity import retry, wait_exponential, stop_after_attempt, retry_if_exception_type
from app.config import CHROMA_DIR, GOOGLE_API_KEY, GEMINI_EMBEDDING_MODEL

_client = chromadb.PersistentClient(path=str(CHROMA_DIR))
_collection = _client.get_or_create_collection(name="documind_chunks")

_embeddings = GoogleGenerativeAIEmbeddings(
    model=GEMINI_EMBEDDING_MODEL,
    google_api_key=GOOGLE_API_KEY,
)


@retry(
    retry=retry_if_exception_type(Exception),
    wait=wait_exponential(multiplier=2, min=5, max=60),
    stop=stop_after_attempt(6),
)
def _embed_batch(texts: list[str]) -> list[list[float]]:
    return _embeddings.embed_documents(texts)


@retry(
    retry=retry_if_exception_type(Exception),
    wait=wait_exponential(multiplier=2, min=5, max=60),
    stop=stop_after_attempt(4),
)
def _embed_query_with_retry(text: str) -> list[float]:
    return _embeddings.embed_query(text)
def get_all_chunks_for_document(document_id: str) -> list[dict]:
    """Fetches all stored chunks for a single document, sorted by page number."""
    results = _collection.get(where={"document_id": document_id})
    chunks = []
    if results["ids"]:
        for i in range(len(results["ids"])):
            chunks.append({
                "text": results["documents"][i],
                "page_number": results["metadatas"][i]["page_number"],
                "filename": results["metadatas"][i]["filename"],
            })
    chunks.sort(key=lambda c: c["page_number"])
    return chunks

def embed_and_store(chunks: list[dict], batch_size: int = 20, delay_seconds: float = 3.0):
    """Embeds chunk texts in small batches (to respect API rate limits) and upserts into Chroma."""
    if not chunks:
        return

    for i in range(0, len(chunks), batch_size):
        batch = chunks[i:i + batch_size]
        texts = [c["text"] for c in batch]
        ids = [c["id"] for c in batch]
        metadatas = [
            {
                "document_id": c["document_id"],
                "filename": c["filename"],
                "page_number": c["page_number"],
            }
            for c in batch
        ]

        vectors = _embed_batch(texts)

        _collection.upsert(
            ids=ids,
            embeddings=vectors,
            documents=texts,
            metadatas=metadatas,
        )

        if i + batch_size < len(chunks):
            time.sleep(delay_seconds)


def delete_document_vectors(document_id: str):
    """Removes all chunks belonging to a document from Chroma."""
    _collection.delete(where={"document_id": document_id})


def query_chunks(query: str, document_ids: list[str] | None, top_k: int = 6) -> list[dict]:
    """Retrieves the most relevant chunks, optionally scoped to specific documents."""
    query_vector = _embed_query_with_retry(query)

    where_filter = None
    if document_ids:
        where_filter = {"document_id": {"$in": document_ids}}

    results = _collection.query(
        query_embeddings=[query_vector],
        n_results=top_k,
        where=where_filter,
    )

    output = []
    if results["ids"] and results["ids"][0]:
        for i in range(len(results["ids"][0])):
            output.append({
                "text": results["documents"][0][i],
                "filename": results["metadatas"][0][i]["filename"],
                "page_number": results["metadatas"][0][i]["page_number"],
                "document_id": results["metadatas"][0][i]["document_id"],
                "distance": results["distances"][0][i] if results.get("distances") else None,
            })
    return output