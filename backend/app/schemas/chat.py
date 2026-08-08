from pydantic import BaseModel
from typing import Optional


class ChatRequest(BaseModel):
    question: str
    document_ids: Optional[list[str]] = None
    conversation_id: Optional[str] = None


class SourceOut(BaseModel):
    document_id: str
    filename: str
    page_number: int
    excerpt: str
    relevance_distance: Optional[float] = None


class ChatResponse(BaseModel):
    answer: str
    sources: list[SourceOut] = []
    conversation_id: str
