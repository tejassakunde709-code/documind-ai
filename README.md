# DocuMind AI

A full-stack RAG (Retrieval-Augmented Generation) document assistant. Upload PDFs, chat with their content and get citation-backed answers, generate structured summaries, compare two documents side by side, and revisit past conversations.

## Features

* &#x20;**PDF upload** with OCR fallback for scanned/image-only documents
* &#x20;**Citation-backed chat** — every answer links back to the exact page it came from
* &#x20;**AI summaries** — structured, map-reduce summarization per document
* &#x20;**Document comparison** — ask questions across two documents at once
* &#x20;**Conversation history** — past chats persist and can be reopened
* &#x20;**Authentication** — per-user login with a profile menu and logout
* &#x20;**Responsive UI** — works on desktop and mobile

## Tech Stack

**Backend**

* Python 3.13, FastAPI, Uvicorn
* SQLAlchemy + SQLite (dev)
* ChromaDB (persistent local vector store)
* Google Gemini via "langchain-google-genai" — "gemini-3.1-flash-lite" (chat), "models/gemini-embedding-001" (embeddings)
* PyMuPDF for text extraction + Tesseract OCR fallback
* `tenacity` for retry/backoff around every Gemini API call

**Frontend**

* React + TypeScript + Vite
* Tailwind CSS
* "react-markdown" + "remark-gfm" for rendering chat responses

## Project Structure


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
           ├── pdf\\\_service.py       # extraction + OCR fallback + chunking
           ├── vector\\\_store.py      # Chroma embed/upsert/query
           ├── document\\\_service.py  # upload orchestration, dedup by hash
           ├── chat\\\_service.py      # RAG retrieval + prompt + LLM call
           ├── summary\\\_service.py   # map-reduce summarization
           └── compare\\\_service.py   # two-document structured comparison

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
---

## Getting Started

### Prerequisites

* Python 3.13+
* Node.js 18+
* A Google Gemini API key

### Backend setup

\-->bash
cd backend
python -m venv venv
source venv/bin/activate   # on Windows: venv\\\\Scripts\\\\activate
pip install -r requirements.txt

\---

Create a ".env" file in "backend/":

\---
GEMINI\\\_API\\\_KEY=your\\\_api\\\_key\\\_here
DATABASE\\\_URL=sqlite:///./documind.db
SECRET\\\_KEY=your\\\_jwt\\\_secret\\\_here


\---

Run the server:

\-->bash
uvicorn app.main:app --reload
---

Backend runs at 'http://localhost:8000'.

### Frontend setup

bash
cd frontend
npm install
npm run dev
---

Frontend runs at "http://localhost:5173".

## API Endpoints

|Method|Endpoint|Description|
|-|-|-|
|POST|/api/auth/signup|Create an account|
|POST|/api/auth/login|Log in, returns access token|
|GET|/api/auth/me|Get current user|
|POST|/api/documents/upload|Upload one or more PDFs|
|GET|/api/documents|List uploaded documents|
|DELETE|/api/documents/{id}|Delete a document|
|GET|/api/documents/{id}/file|Serve the PDF (inline)|
|POST|/api/documents/{id}/summary|Generate a summary|
|POST|/api/documents/compare|Compare two documents|
|POST|/api/chat|Send a chat message|
|GET|/api/conversations|List conversation history|
|DELETE|/api/conversations/{id}|Delete a conversation|

## Known Limitations / Roadmap

* \[ ] Streaming responses (currently waits for the full answer)
* \[ ] Rate limiting for public deployment
* \[ ] Drag-and-drop upload wiring
* \[ ] Multi-document combined summaries
* \[ ] Production deployment (Vercel + Render + Supabase + Chroma Cloud)

## License

MIT License



Copyright (c) 2026 Tejas



Permission is hereby granted, free of charge, to any person obtaining a copy of this software and associated documentation files (the "Software"), to deal in the Software without restriction, including without limitation the rights

to use, copy, modify, merge, publish, distribute, sublicense, and/or sell copies of the Software, and to permit persons to whom the Software is furnished to do so, subject to the following conditions:



The above copyright notice and this permission notice shall be included in all copies or substantial portions of the Software.



THE SOFTWARE IS PROVIDED "AS IS", WITHOUT WARRANTY OF ANY KIND, EXPRESS OR IMPLIED, INCLUDING BUT NOT LIMITED TO THE WARRANTIES OF MERCHANTABILITY,FITNESS FOR A PARTICULAR PURPOSE AND NONINFRINGEMENT. IN NO EVENT SHALL THE

AUTHORS OR COPYRIGHT HOLDERS BE LIABLE FOR ANY CLAIM, DAMAGES OR OTHER LIABILITY, WHETHER IN AN ACTION OF CONTRACT, TORT OR OTHERWISE, ARISING FROM, OUT OF OR IN CONNECTION WITH THE SOFTWARE OR THE USE OR OTHER DEALINGS IN THE

SOFTWARE.

