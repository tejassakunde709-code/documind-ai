from pydantic import BaseModel
from datetime import datetime
from typing import Optional


class DocumentOut(BaseModel):
    id: str
    filename: str
    page_count: int
    status: str  # "processing" | "indexed" | "failed"
    uploaded_at: datetime
    error_message: Optional[str] = None

    class Config:
        from_attributes = True


class DocumentUploadResult(BaseModel):
    documents: list[DocumentOut]
    errors: list[str] = []