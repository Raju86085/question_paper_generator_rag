# RAG-Based Question Paper Generator

<<<<<<< HEAD
A web application for uploading course material, generating source-grounded questions, reviewing questions, and assembling exam papers.
=======
Generates examination question papers from a lecturer's own study material. Uploaded
documents are parsed, chunked, and indexed; questions are then generated **only** from
retrieved chunks, reviewed by a human, and assembled into a paper against a marks
blueprint that can be exported as PDF or DOCX with an optional answer key.

FastAPI backend, React + Vite frontend, SQLite by default.

---

## How the RAG pipeline works

```
 upload  ──▶  parse  ──▶  clean  ──▶  chunk  ──▶  embed  ──▶  store
  PDF/          PyMuPDF    strip      heading-    MiniLM      SQLite
  DOCX/         python-    headers/   aware,      (optional)  (chunks +
  PPTX          docx/pptx  footers/   sentence-               vectors)
                (+OCR)     page nums  safe

 generate ──▶ retrieve ──▶ rank ──▶ prompt ──▶ validate ──▶ question bank
              metadata     hybrid    grounded   drop         pending →
              filter       cosine +  system +   unusable     approved /
              (subject,    BM25-ish  context    output,      rejected /
               unit)       keyword   blocks     keep only    duplicate
                                                real chunk
                                                ids

 assemble ──▶ select against blueprint ──▶ export
              type mix, unit weightage,     PDF / DOCX
              total marks                   (+ answer key)
```

Retrieval is **hybrid**: cosine similarity over stored embeddings, combined with a
TF-IDF-style keyword score (default weighting 0.7 vector / 0.3 keyword). When no
embeddings are present the ranker falls back to pure keyword scoring and the API
reports `semantic_search_used: false` rather than pretending otherwise.

---
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad

## Documentation

- [Complete project documentation (PDF)](docs/project_documentation.pdf)
- [Editable documentation source (Markdown)](docs/project_documentation.md)

## Project structure

Every directory below exists in the repository.

```text
backend/
  app/
<<<<<<< HEAD
    api/v1/endpoints/     FastAPI routes
    core/                 Settings and authentication
    db/                   SQLAlchemy models and sessions
    schemas/              API request and response models
    services/             Ingestion, chunking, retrieval, generation, export
    workers/              Document processing pipeline
  tests/                  API, integration, and unit tests
  requirements.txt        Python dependencies
  pyproject.toml          Python project and test configuration
frontend/
  src/
    api/                  Backend client functions
    components/           Shared UI
    pages/                Dashboard, study materials, questions, paper builder
    styles/               Application theme and responsive layout
docs/                     Project manual and PDF build script
data/                     Local uploads and generated exports
run_project.ps1            One-command local launcher
```

## Requirements

- Python 3.11 or newer
- Node.js 18 or newer
- Tesseract OCR on `PATH` when processing scanned PDF pages

## Run locally (Windows PowerShell)

Open two terminals. In the first:

```powershell
cd "C:\Users\HP\final year project\backend"
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

In the second:

```powershell
cd "C:\Users\HP\final year project\frontend"
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open `http://localhost:5173`. The API health check is at `http://127.0.0.1:8000/api/health`; interactive API documentation is at `http://127.0.0.1:8000/docs`.

The local frontend API URL is `http://localhost:8000/api`. Keep the `/api` prefix; this project does not use `/api/v1`.

## Start both servers with one command

After completing the setup above, run this from the repository root:

```powershell
powershell.exe -ExecutionPolicy Bypass -File .\run_project.ps1
```

The launcher detects this PC's LAN IPv4 address, opens backend and frontend terminals, and prints the address to use. Default ports are 8000 (API) and 5173 (frontend). Open the printed frontend address from another device on the same trusted Wi-Fi. If a port is already in use, pass `-BackendPort` or `-FrontendPort` to select another.

The development API is not fully protected by authentication. Use LAN access only on a trusted private network.

## Configuration

Backend settings are read from `backend/.env`; see `backend/.env.example`. The default database is SQLite, local files are stored under `data/`, and question generation uses the built-in template provider. To use OpenAI, set `LLM_PROVIDER=openai` and provide `LLM_API_KEY`. Replace `AUTH_SECRET`, disable debug mode, and restrict CORS before deployment.

## Run tests

```powershell
cd "C:\Users\HP\final year project\backend"
.\.venv\Scripts\python.exe -m pytest -q
```

The complete workflow and API reference are in the [project manual](docs/project_documentation.md).
=======
    api/v1/endpoints/     health, auth, subjects, documents, retrieval,
                          generation, questions, papers, analytics
    core/                 config (pydantic-settings), auth (HMAC bearer tokens)
    db/                   engine/session, declarative base, ORM models
    schemas/              pydantic request and response models
    services/
      ingestion/parsers/  PDF (PyMuPDF), DOCX, PPTX, OCR fallback (Tesseract)
      ingestion/          upload validation, storage, text cleaning
      chunking/           heading-aware, sentence-safe splitter with overlap
      embeddings/         all-MiniLM-L6-v2 wrapper + availability probe
      retrieval/          hybrid ranking + shared chunk selection
      generation/         provider dispatch, prompts, OpenAI and template providers
      question_bank/      near-duplicate detection
      assembly/           blueprint-constrained question selection
      exports/            shared layout + PDF and DOCX writers
    workers/              background document processing pipeline
  tests/                  53 tests: API, integration, and unit
frontend/
  src/
    api/                  typed client functions per resource
    components/           layout shell, document table, uploader, dashboard stats
    pages/                Auth, Dashboard, Documents, Generation, QuestionBank, PaperBuilder
    styles/               single global stylesheet
    types/                shared TypeScript types
data/                     gitignored uploads, exports, and vector data
```

There is no `alembic/` directory: tables are created on startup by `init_db()`. See
[Known limitations](#known-limitations).

---

## Running locally

Backend requires Python 3.11+; frontend requires Node.js 18+.

### Start both services

With backend dependencies installed in `backend/.venv` and frontend dependencies
installed with `npm install`, run this from the repository root:

```bash
./run-local.sh
```

Open <http://localhost:5173>, create an account, and follow the four steps on Home.
The API runs at <http://localhost:8000>. Press Ctrl+C to stop both services.
The script uses polling for frontend file changes to accommodate machines with
limited file watchers. Optional semantic embeddings can be installed later;
keyword retrieval and offline generation work without them.

### Backend

```bash
cd backend
python3.11 -m venv .venv
source .venv/bin/activate          # Windows: .\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"
cp .env.example .env               # Windows: Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

Interactive API docs are then at <http://localhost:8000/docs>.

### Frontend

```bash
cd frontend
npm install
cp .env.example .env               # optional; defaults to http://localhost:8000/api
npm run dev
```

### Tests

```bash
cd backend
python -m pytest -q                # 53 tests
cd ../frontend
npm run build                      # type-checks and builds
```

---

## Configuration

All backend settings live in `backend/.env`.

| Variable | Default | Purpose |
|---|---|---|
| `DATABASE_URL` | `sqlite:///./rag_question_paper.db` | Any SQLAlchemy URL; use PostgreSQL in deployment. |
| `STORAGE_ROOT` | `../data` | Where uploads and exports are written. |
| `CORS_ORIGINS` | `http://localhost:5173,...` | Comma-separated allowed origins. |
| `AUTH_SECRET` | `change-me-in-production` | HMAC signing key for bearer tokens. **Replace before deploying.** |
| `LLM_PROVIDER` | `template` | `openai` or `template`. |
| `LLM_API_KEY` | *(empty)* | Required when `LLM_PROVIDER=openai`. |
| `LLM_MODEL` | `gpt-4o-mini` | Any chat-completions model. |
| `DEBUG` | `true` | FastAPI debug mode. |

### AI settings in the app

Open **Settings** from the sidebar to select OpenAI or offline templates, enter a
model name, and save an API key. Saved settings apply to the shared workspace and
take effect on the next generation request without restarting the server. Before
settings are saved, the app uses the `LLM_*` environment variables.

Leave the API key blank to retain the existing key. Enter a replacement to rotate
it, or select offline templates and check **Remove the saved key** to remove it.
The authenticated `GET /api/settings/ai` and `PUT /api/settings/ai` endpoints return
only whether a key is configured, never the key itself. Credentials are stored in
the server database in plaintext; restrict access to the database and its backups.
All signed-in users can change these shared settings in the current single-workspace app.

### Choosing a generator

**`template` (default)** — runs with no API key and no network. It builds questions from
the retrieved chunks using Bloom-level and difficulty-specific frames. Every question is
grounded in a real sentence from the source, and the requested Bloom level genuinely
changes the wording. Useful for offline demonstration, but the phrasing is formulaic.

**`openai`** — sends the retrieved chunks to an OpenAI chat model with a prompt that
carries the grounding rules, the question type, the Bloom level, the difficulty, and the
mark weighting. The response is parsed and validated: malformed JSON is rejected, MCQs
without four options are dropped, answer letters are normalised, and any chunk id the
model invents is discarded in favour of a real one.

```bash
# backend/.env
LLM_PROVIDER=openai
LLM_API_KEY=sk-...
LLM_MODEL=gpt-4o-mini
```

`POST /api/generate` reports which generator produced a batch in its `provider` field,
and the UI shows a warning while the offline template engine is in use.

### Enabling semantic search

Embeddings are optional. `sentence-transformers` is declared as a dependency, but if it
is not importable, documents still process and retrieval falls back to keyword ranking.
Check the state through the API rather than guessing:

- `GET /api/documents/{id}` → `embedded_chunk_count`, `semantic_search_ready`
- `GET /api/analytics/dashboard` → `chunks_indexed`, `chunks_embedded`, `semantic_search_enabled`
- `POST /api/retrieve` → `semantic_search_used`

Documents uploaded before the model was installed keep null vectors; re-upload them to
index their chunks.

---

## Workflow

1. **Sign up / sign in.** Roles are `faculty` and `reviewer`; both may review.
2. **Upload study material** (PDF, DOCX, or PPTX, up to 25 MB) under Study Materials.
   Processing happens in the background — poll until the status is `ready`.
3. **Generate questions** from the Generate tab: choose unit, topic, question type,
   Bloom level, difficulty, marks, and count.
4. **Review** in the Question Bank tab. Filter by status, edit the text, marks, or model
   answer, then approve or reject. Near-duplicates are flagged automatically.
5. **Assemble a paper** in the Paper Builder against a blueprint (total marks, type mix,
   unit weightage). Only approved questions are eligible.
6. **Export** as PDF or DOCX, with or without the answer key.

---

## API reference

AI settings and question approve/reject operations require a bearer token.

| Method | Path | Purpose |
|---|---|---|
| GET | `/health`, `/api/health` | Liveness check. |
| POST | `/api/auth/signup`, `/api/auth/login` | Returns a bearer token. |
| GET | `/api/auth/me` | Current user. |
| GET/PUT | `/api/settings/ai` | Read or save the shared AI provider, model, and credentials (**auth required**). |
| GET/POST | `/api/subjects` | List and create subjects. |
| GET/PATCH | `/api/subjects/{id}` | Read and update a subject. |
| POST | `/api/documents/upload` | Multipart upload; returns `202` and processes in the background. |
| GET | `/api/documents` | List with `subject_id`, `unit`, `status`, paging. |
| GET | `/api/documents/{id}` | Metadata plus chunk and embedding counts. |
| GET/PATCH | `/api/documents/{id}/status` | Poll or override processing status. |
| POST | `/api/retrieve` | Ranked chunks for a topic or unit. |
| POST | `/api/generate` | Generate and persist grounded questions. |
| GET | `/api/questions` | Filter by `subject_id`, `unit`, `status`. |
| PUT | `/api/questions/{id}` | Edit text, options, answer, or marks. |
| POST | `/api/questions/{id}/approve`, `/reject` | Review actions (**auth required**). |
| POST | `/api/papers/assemble` | Select approved questions against a blueprint. |
| GET | `/api/papers/{id}` | Read an assembled paper. |
| GET/POST | `/api/papers/{id}/export` | `?format=pdf\|docx&include_answer_key=true\|false`. |
| GET | `/api/analytics/dashboard` | Counts plus index coverage and active provider. |

---

## Known limitations

These are deliberate scope boundaries, not defects to be discovered during a demo.

- **No dedicated vector store.** Embeddings are JSON columns in the relational database
  and cosine similarity is computed in Python across every candidate chunk. This is
  correct but linear; it is fine for a few thousand chunks, not for a large corpus.
  `data/vector_db/` is reserved for a future FAISS or Chroma adapter and is currently
  unused.
- **No migrations.** `init_db()` calls `create_all()` at startup, which creates missing
  tables but never alters existing ones. Adding Alembic is required before running
  against a database that already holds data.
- **Uneven authentication.** Only AI settings and the approve and reject endpoints require a token.
  Upload, generation, assembly, and export are open, which suits a single-tenant
  demonstration but not a shared deployment.
- **Duplicate detection is pairwise.** Every new question is compared against the
  approved pool with `SequenceMatcher`, which is O(n) per question.
- **The template generator is formulaic** by construction. It guarantees grounding and
  Bloom-level variation, not natural examiner phrasing. Set `LLM_PROVIDER=openai` for
  publication-quality wording.
- **OCR requires Tesseract on `PATH`.** Without it, scanned pages contribute a warning
  and no text.
>>>>>>> 1a813fb4eaff5c2916cba797b388b19cb15c96ad
