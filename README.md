# RAG Codebase Q&A

Upload a codebase (loose files or a `.zip`), it gets chunked with line numbers preserved,
embedded, and stored in Qdrant. Ask questions in chat and get answers that cite exact
`file_path:start_line-end_line`.

## Architecture

```
React (Vite)  ──HTTP──►  FastAPI
                            ├── /api/upload  → chunk files → embed (OpenAI) → upsert to Qdrant
                            └── /api/chat    → embed query → search Qdrant → GPT answer + sources
                                                                    │
                                                                 Qdrant (vector DB)
```

- **Chunking** (`app/chunking.py`): splits each file into ~60-line windows with 10-line
  overlap, snapping the cut to a nearby function/class/heading boundary when possible.
  Every chunk keeps its real `start_line`/`end_line`.
- **Multi-tenancy**: each upload batch is tagged with a `project` field in Qdrant payload
  and filtered on at query time, so you can index multiple codebases in one collection.
- **Citations**: the LLM is instructed to cite `(file:line-line)` and the API separately
  returns the top-k retrieved chunks as structured `sources` so the UI can render them
  even if the model forgets to cite inline.

## 1. Prerequisites

- Docker + Docker Compose
- An OpenAI API key (for embeddings + chat). Swap `app/embeddings.py` / `app/rag.py`
  for another provider if you don't want to use OpenAI.

## 2. Local setup (Docker — recommended)

```bash
cd rag-codebase-qa/backend
cp .env.example .env
# edit .env and set OPENAI_API_KEY

cd ..
docker compose up --build
```

- Frontend: http://localhost:5173
- Backend: http://localhost:8000/health
- Qdrant dashboard: http://localhost:6333/dashboard

## 3. Local setup (without Docker)

**Qdrant:**
```bash
docker run -p 6333:6333 qdrant/qdrant:v1.11.3
```

**Backend:**
```bash
cd backend
python -m venv venv && source venv/bin/activate
pip install -r requirements.txt
cp .env.example .env   # set OPENAI_API_KEY, QDRANT_URL=http://localhost:6333
uvicorn app.main:app --reload --port 8000
```

**Frontend:**
```bash
cd frontend
npm install
echo "VITE_API_URL=http://localhost:8000" > .env
npm run dev
```

## 4. Using it

1. Type a project name (e.g. `payments-service`).
2. Drop your source folder as a `.zip`, or select individual files.
3. Ask questions once "files/chunks indexed" appears — e.g. "where do we validate
   webhook signatures?" Answers show the retrieved snippets with line numbers below
   the reply.

## 5. Deployment

**Qdrant Cloud** (managed, free tier available) is the easiest path instead of
self-hosting Qdrant:
1. Create a cluster at https://cloud.qdrant.io, grab the URL + API key.
2. In `backend/.env`, set `QDRANT_URL` to that URL and add an API key header —
   in `app/vector_store.py` pass `api_key=settings.qdrant_api_key` to `QdrantClient`
   (add `qdrant_api_key` to `Settings`).

**Backend on Render / Fly.io:**
- Point the service at `backend/Dockerfile`.
- Set env vars: `OPENAI_API_KEY`, `QDRANT_URL`, `QDRANT_COLLECTION`, `ALLOWED_ORIGINS`
  (your deployed frontend URL).

**Frontend on Render / Vercel / Fly.io:**
- Build with `VITE_API_URL` set to your deployed backend URL (build arg if using
  the provided Dockerfile, or an env var if using a static build pipeline).

**docker-compose on a single VM:**
```bash
docker compose -f docker-compose.yml up -d --build
```
Put a reverse proxy (Caddy/Nginx) in front for TLS.

## 6. Key files

```
backend/app/
  config.py       settings + allowed file extensions
  chunking.py      code-aware line-based chunker
  embeddings.py    OpenAI embedding calls
  vector_store.py  Qdrant collection/upsert/search
  ingestion.py     zip/file parsing → chunk → embed → upsert pipeline
  rag.py           retrieval + prompt + citation formatting
  routes/          /api/upload, /api/chat, /api/projects
frontend/src/
  App.jsx              layout, project switcher
  components/UploadPanel.jsx   drag-drop / zip upload
  components/ChatPanel.jsx     chat thread + composer
  components/SourceCard.jsx    per-citation snippet card
```

## 7. Extending

- **Bigger repos**: raise `MAX_FILE_SIZE_MB`, add background task queue (Celery/RQ)
  so `/api/upload` returns immediately and indexes async.
- **Better code chunking**: swap the boundary-line heuristic in `chunking.py` for a
  tree-sitter based AST chunker per language.
- **Auth**: add an API-key or JWT dependency to the FastAPI routes before deploying
  publicly, since anyone can currently upload/query any project name.
- **Java stack**: the same architecture maps directly to Spring AI — `VectorStore`
  interface + `QdrantVectorStore`, `@RestController` for upload/chat, and Spring AI's
  `TokenTextSplitter` or a custom `DocumentTransformer` for the line-aware chunking.
