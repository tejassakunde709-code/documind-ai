import hashlib
import shutil
from pathlib import Path
from sqlalchemy.orm import Session

from app.config import PDF_DIR
from app.db.models import Document
from app.services.pdf_service import extract_pages, chunk_pages
from app.services.vector_store import embed_and_store, delete_document_vectors


def compute_file_hash(file_path: Path) -> str:
    hasher = hashlib.sha256()
    with open(file_path, "rb") as f:
        for block in iter(lambda: f.read(8192), b""):
            hasher.update(block)
    return hasher.hexdigest()


def process_upload(db: Session, temp_path: Path, original_filename: str, user_id: str) -> Document:
    file_hash = compute_file_hash(temp_path)

    existing = (
        db.query(Document)
        .filter(Document.content_hash == file_hash, Document.status == "indexed", Document.user_id == user_id)
        .first()
    )
    if existing:
        temp_path.unlink(missing_ok=True)
        return existing

    doc = Document(
        user_id=user_id,
        filename=original_filename,
        stored_path="",
        status="processing",
        content_hash=file_hash,
    )
    db.add(doc)
    db.commit()
    db.refresh(doc)

    final_path = PDF_DIR / f"{doc.id}.pdf"
    shutil.move(str(temp_path), str(final_path))
    doc.stored_path = str(final_path)
    db.commit()

    try:
        pages = extract_pages(str(final_path))
        chunks = chunk_pages(pages, document_id=doc.id, filename=original_filename)
        embed_and_store(chunks)

        doc.page_count = len(pages)
        doc.status = "indexed"
        db.commit()
        db.refresh(doc)
    except Exception as e:
        doc.status = "failed"
        doc.error_message = str(e)
        db.commit()
        db.refresh(doc)

    return doc


def delete_document(db: Session, document: Document):
    delete_document_vectors(document.id)
    file_path = Path(document.stored_path)
    if file_path.exists():
        file_path.unlink()
    db.delete(document)
    db.commit()