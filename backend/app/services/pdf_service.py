import fitz  # PyMuPDF
import pytesseract
from PIL import Image
import io
from langchain_text_splitters import RecursiveCharacterTextSplitter
from app.config import CHUNK_SIZE, CHUNK_OVERLAP

# Point pytesseract to the installed Tesseract binary
pytesseract.pytesseract.tesseract_cmd = r"C:\Program Files\Tesseract-OCR\tesseract.exe"


def extract_pages(pdf_path: str) -> list[dict]:
    """Returns a list of {page_number, text} for each page in the PDF.
    Falls back to OCR if a page has no extractable text layer (e.g. scanned pages)."""
    pages = []
    doc = fitz.open(pdf_path)
    for i, page in enumerate(doc):
        text = page.get_text().strip()

        if not text:
            # No embedded text layer — render page as image and OCR it
            pix = page.get_pixmap(dpi=200)
            img_bytes = pix.tobytes("png")
            image = Image.open(io.BytesIO(img_bytes))
            text = pytesseract.image_to_string(image).strip()

        pages.append({"page_number": i + 1, "text": text})
    doc.close()
    return pages


def chunk_pages(pages: list[dict], document_id: str, filename: str) -> list[dict]:
    """Splits each page's text into overlapping chunks, preserving page metadata."""
    splitter = RecursiveCharacterTextSplitter(
        chunk_size=CHUNK_SIZE,
        chunk_overlap=CHUNK_OVERLAP,
        separators=["\n\n", "\n", ". ", " ", ""],
    )

    chunks = []
    chunk_counter = 0
    for page in pages:
        if not page["text"]:
            continue
        page_chunks = splitter.split_text(page["text"])
        for text in page_chunks:
            chunk_counter += 1
            chunks.append({
                "id": f"{document_id}_chunk_{chunk_counter}",
                "text": text,
                "document_id": document_id,
                "filename": filename,
                "page_number": page["page_number"],
            })
    return chunks