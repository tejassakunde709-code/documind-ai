import tempfile
from pathlib import Path
from fastapi import APIRouter, UploadFile, File, Depends, HTTPException
from fastapi.responses import FileResponse
from pydantic import BaseModel
from sqlalchemy.orm import Session

from app.db.session import get_db
from app.db.models import Document, User
from app.schemas.document import DocumentOut, DocumentUploadResult
from app.services.document_service import process_upload, delete_document
from app.services.summary_service import summarize_document
from app.services.compare_service import compare_documents
from app.config import MAX_FILE_SIZE_MB, ALLOWED_CONTENT_TYPES
from app.dependencies import get_current_user

router = APIRouter(prefix="/api/documents", tags=["documents"])


class CompareRequest(BaseModel):
    document_id_a: str
    document_id_b: str


@router.post("/upload", response_model=DocumentUploadResult)
async def upload_documents(
    files: list[UploadFile] = File(...),
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    results = []
    errors = []

    for file in files:
        if file.content_type not in ALLOWED_CONTENT_TYPES:
            errors.append(f"{file.filename}: not a PDF file")
            continue

        with tempfile.NamedTemporaryFile(delete=False, suffix=".pdf") as tmp:
            tmp_path = Path(tmp.name)
            while chunk := await file.read(1024 * 1024):
                tmp.write(chunk)

        size_mb = tmp_path.stat().st_size / (1024 * 1024)
        if size_mb > MAX_FILE_SIZE_MB:
            tmp_path.unlink(missing_ok=True)
            errors.append(f"{file.filename}: exceeds {MAX_FILE_SIZE_MB}MB limit")
            continue

        try:
            doc = process_upload(db, tmp_path, file.filename, current_user.id)
            results.append(doc)
        except Exception as e:
            errors.append(f"{file.filename}: {str(e)}")

    return DocumentUploadResult(documents=results, errors=errors)


@router.get("", response_model=list[DocumentOut])
def list_documents(db: Session = Depends(get_db), current_user: User = Depends(get_current_user)):
    return (
        db.query(Document)
        .filter(Document.user_id == current_user.id)
        .order_by(Document.uploaded_at.desc())
        .all()
    )


@router.post("/compare")
def compare_two_documents(
    payload: CompareRequest,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc_a = db.query(Document).filter(Document.id == payload.document_id_a, Document.user_id == current_user.id).first()
    doc_b = db.query(Document).filter(Document.id == payload.document_id_b, Document.user_id == current_user.id).first()

    if not doc_a or not doc_b:
        raise HTTPException(status_code=404, detail="One or both documents not found")

    try:
        result = compare_documents(doc_a.id, doc_a.filename, doc_b.id, doc_b.filename)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return result


@router.post("/{document_id}/summary")
def summarize_single_document(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")

    try:
        result = summarize_document(doc.id, doc.filename)
    except ValueError as e:
        raise HTTPException(status_code=400, detail=str(e))

    return result


@router.delete("/{document_id}")
def remove_document(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    delete_document(db, doc)
    return {"status": "deleted", "document_id": document_id}


@router.get("/{document_id}/file")
def get_document_file(
    document_id: str,
    db: Session = Depends(get_db),
    current_user: User = Depends(get_current_user),
):
    doc = db.query(Document).filter(Document.id == document_id, Document.user_id == current_user.id).first()
    if not doc:
        raise HTTPException(status_code=404, detail="Document not found")
    file_path = Path(doc.stored_path)
    if not file_path.exists():
        raise HTTPException(status_code=404, detail="File not found on disk")
    return FileResponse(
        path=file_path,
        media_type="application/pdf",
        headers={"Content-Disposition": f'inline; filename="{doc.filename}"'},
    )