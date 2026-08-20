# DocuMind AI

A full-stack RAG (Retrieval-Augmented Generation) document assistant. Upload PDFs, chat with their content and get citation-backed answers, generate structured summaries, compare two documents side by side, and revisit past conversations.

## Features

- 📄 **PDF upload** with OCR fallback for scanned/image-only documents
- 💬 **Citation-backed chat** — every answer links back to the exact page it came from
- 🧠 **AI summaries** — structured, map-reduce summarization per document
- 🔍 **Document comparison** — ask questions across two documents at once
- 🕘 **Conversation history** — past chats persist and can be reopened
- 🔐 **Authentication** — per-user login with a profile menu and logout
- 📱 **Responsive UI** — works on desktop and mobile

## Tech Stack

**Backend**
- Python 3.13, FastAPI, Uvicorn
- SQLAlchemy + SQLite (dev)
- ChromaDB (persistent local vector store)
- Google Gemini via `langchain-google-genai` — `gemini-3.1-flash-lite` (chat), `models/gemini-embedding-001` (embeddings)
- PyMuPDF for text extraction + Tesseract OCR fallback
- `tenacity` for retry/backoff around every Gemini API call

**Frontend**
- React + TypeScript + Vite
- Tailwind CSS
- `react-markdown` + `remark-gfm` for rendering chat responses

## Project Structure

```
backend/
 └── app/
      ├── main.py               # FastAPI app, CORS, router registration
      ├── config.py              # env vars
      ├── core/                  # security/auth helpers
      ├── dependencies.py        # shared FastAPI dependencies
      ├── db/models.py           # Document, Conversation, Message, User
      ├── schemas/                # Pydantic I/O models
      ├── routers/
      │    ├── auth.py           # login / signup / current user
      │    ├── documents.py      # upload, list, delete, summary, compare, serve file
      │    ├── chat.py           # POST /api/chat
      │    └── conversations.py  # list/get/delete history
      └── services/
           ├── pdf_service.py       # extraction + OCR fallback + chunking
           ├── vector_store.py      # Chroma embed/upsert/query
           ├── document_service.py  # upload orchestration, dedup by hash
           ├── chat_service.py      # RAG retrieval + prompt + LLM call
           ├── summary_service.py   # map-reduce summarization
           └── compare_service.py   # two-document structured comparison

frontend/
 └── src/
      ├── App.tsx
      ├── api/client.ts
      ├── types.ts
      └── components/
           ├── Sidebar.tsx
           ├── ChatPanel.tsx
           ├── ProfileMenu.tsx
           ├── ConversationHistory.tsx
           ├── SummaryModal.tsx
           ├── CompareView.tsx
           └── LoginScreen.tsx
```

## Getting Started

### Prerequisites
- Python 3.13+
- Node.js 18+
- A Google Gemini API key

### Backend setup

```bash
cd backend
python -m venv venv
source venv/bin/activate   # on Windows: venv\Scripts\activate
pip install -r requirements.txt
```

Create a `.env` file in `backend/`:

```
GEMINI_API_KEY=your_api_key_here
DATABASE_URL=sqlite:///./documind.db
SECRET_KEY=your_jwt_secret_here
```

Run the server:

```bash
uvicorn app.main:app --reload
```

Backend runs at `http://localhost:8000`.

### Frontend setup

```bash
cd frontend
npm install
npm run dev
```

Frontend runs at `http://localhost:5173`.

## API Endpoints

| Method | Endpoint | Description |
|---|---|---|
| POST | `/api/auth/signup` | Create an account |
| POST | `/api/auth/login` | Log in, returns access token |
| GET | `/api/auth/me` | Get current user |
| POST | `/api/documents/upload` | Upload one or more PDFs |
| GET | `/api/documents` | List uploaded documents |
| DELETE | `/api/documents/{id}` | Delete a document |
| GET | `/api/documents/{id}/file` | Serve the PDF (inline) |
| POST | `/api/documents/{id}/summary` | Generate a summary |
| POST | `/api/documents/compare` | Compare two documents |
| POST | `/api/chat` | Send a chat message |
| GET | `/api/conversations` | List conversation history |
| DELETE | `/api/conversations/{id}` | Delete a conversation |

## Known Limitations / Roadmap

- [ ] Streaming responses (currently waits for the full answer)
- [ ] Rate limiting for public deployment
- [ ] Drag-and-drop upload wiring
- [ ] Multi-document combined summaries
- [ ] Production deployment (Vercel + Render + Supabase + Chroma Cloud)

## License

This project is for personal/educational use. Add a license of your choice here (MIT, Apache 2.0, etc.) if you plan to open-source it.
