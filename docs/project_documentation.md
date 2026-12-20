# RAG-Based Question Paper Generator

## Complete Project Manual

**Audience:** project evaluators, faculty users, reviewers, and developers

**Project type:** final-year project

**Last verified:** 20 December 2026

## Contents

1. Project overview
2. Features and user roles
3. Architecture and data flow
4. Local installation and startup
5. Faculty and Reviewer login guides
6. User workflows
7. API reference
8. Data model and local storage
9. Configuration and deployment notes
10. Tests and verification
11. Troubleshooting

## 1. Project overview

The Question Paper Generator is a web application that uses uploaded course material to create draft exam questions. Users upload study files, wait for extraction and indexing, generate questions using a selected ready file, review their status, and assemble a question paper from approved questions.

The project has two main parts:

- **Frontend:** React 18 and TypeScript, built and served during development by Vite.
- **Backend:** Python 3.11+, FastAPI, Pydantic, and SQLAlchemy.
- **Database:** SQLite by default for local development.
- **File processing:** PDF, DOCX, and PPTX text extraction. Scanned PDF pages can use Tesseract OCR when installed.
- **Question generation:** a built-in template provider is the default. An OpenAI provider can be selected by configuration.
- **Retrieval:** ranks text chunks using keyword relevance and, when available, local sentence-transformer embeddings.

This is an academic/local-development application. Review the security and deployment notes before exposing it to a public network.

## 2. Features and user roles

### Main features

- Sign-up and sign-in for Faculty and Reviewer accounts.
- Dashboard showing document, question, approval, and paper counts.
- Upload and process course materials, with searchable files and processing statuses.
- Generate short answer, multiple choice, long answer, or numerical questions.
- Select one particular ready file as the source for question generation.
- Filter questions by all, not approved, or approved status.
- Approve or reject question records through the question bank API.
- Assemble a question paper using a blueprint and approved questions only.
- Preview a paper and download it as PDF or DOCX.
- Responsive interface for desktop, tablet, and mobile layouts.

### Faculty login guide

1. Start the backend and frontend using the commands in Section 4.
2. Open `http://localhost:5173`.
3. If this is the first use, select **Create Account**.
4. Enter an email address, a password with at least 8 characters, and choose **Faculty** as the account role.
5. Select **Create account**. The account is created in the configured database.
6. For later visits, select **Sign In** and use that same email and password.
7. Use **Study Materials** to upload files, **Questions** to create and review questions, and **Paper Builder** to prepare a paper.

### Reviewer login guide

1. Open `http://localhost:5173`.
2. Select **Create Account** and enter an email and a password with at least 8 characters.
3. Choose **Reviewer** as the role and select **Create account**.
4. For later visits, select **Sign In** with the same account details.
5. Open **Questions** to inspect questions and use the available approval action. Use **Paper Builder** to preview or export a paper after suitable questions have been approved.

There are no default demo accounts or passwords in the repository. Create separate accounts for faculty and reviewers; do not share passwords or place them in documentation. The current UI presents the same workspace to both roles. At the API layer, question approval and rejection require a bearer token, and the current `require_reviewer` policy accepts `faculty`, `reviewer`, and `admin` roles. Self-sign-up accepts only Faculty and Reviewer.

## 3. Architecture and data flow

```text
Browser (React / Vite)
        |
        | HTTP JSON and multipart upload requests
        v
FastAPI application (/api)
        |
        +--> SQLAlchemy --> SQLite database
        |
        +--> data/uploads/  original study files
        |
        +--> document processing:
        |      parse -> clean -> chunk -> optional embeddings
        |
        +--> retrieval -> question generation -> question bank
        |
        +--> approved-question selection -> paper -> PDF or DOCX export
```

### Document processing

1. The upload endpoint validates the file name, extension, and size.
2. The file is stored under the configured storage directory, normally `data/uploads/`.
3. The API returns an accepted response and schedules document processing using FastAPI background tasks.
4. The processor extracts text, cleans it, splits it into overlapping chunks, and attempts to generate local embeddings.
5. The document status changes through `uploaded`, `processing`, and then `ready`; failures are saved as `failed` with an error message.
6. When embeddings are unavailable, keyword-based retrieval remains available.

Supported extensions are `.pdf`, `.docx`, and `.pptx`; the upload limit is 25 MB. PDF text is extracted with PyMuPDF. Image-only PDF pages use the optional local Tesseract OCR integration.

### Retrieval and generation

The generation request must have a source scope: a document ID, unit, or topic. The frontend currently requires a specific ready document. The backend filters to ready chunks and, when `document_id` is provided, limits the source to that document. Retrieval combines keyword relevance with cosine similarity when embeddings can be produced.

The default `template` provider creates simple template-based questions from retrieved source text. For model-generated questions, configure the OpenAI provider and API key. Generated questions are saved with source chunk IDs and initially receive `pending` status unless detected as duplicates.

### Paper assembly

The paper builder creates a blueprint with a unit, total marks, and requested counts by question type. The assembly endpoint considers only questions whose status is `approved`. If there are insufficient matching approved questions, the response includes a warning describing any mark total or type-count shortfall.

## 4. Local installation and startup

### Prerequisites

- Windows PowerShell (commands below), or equivalent shell commands.
- Python 3.11 or newer.
- Node.js 18 or newer and npm.
- Tesseract installed and available on `PATH` if scanned PDFs must be processed.

### Backend setup

Run these commands from a new PowerShell terminal:

```powershell
cd "C:\Users\HP\final year project\backend"
py -3.11 -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

Keep this terminal open while using the app. If PowerShell blocks activation, use the venv interpreter directly instead:

```powershell
.\.venv\Scripts\python.exe -m pip install -r requirements.txt
.\.venv\Scripts\python.exe -m uvicorn app.main:app --reload --host 127.0.0.1 --port 8000
```

### Frontend setup

Open a second PowerShell terminal:

```powershell
cd "C:\Users\HP\final year project\frontend"
npm install
if (-not (Test-Path .env)) { Copy-Item .env.example .env }
npm run dev
```

Open `http://localhost:5173` in a browser. Keep both terminals running. The frontend API base URL should be `http://localhost:8000/api`, matching the backend's default API prefix.

### Start both servers with one command

After the initial backend and frontend setup is complete, run this from the repository root:

```powershell
powershell.exe -ExecutionPolicy Bypass -File .\run_project.ps1
```

The launcher detects the computer's LAN IPv4 address, opens separate backend and frontend terminals, and prints the URL to use on the same Wi-Fi. The default ports are 8000 for the API and 5173 for the frontend. It configures the API URL and CORS origin for that address. If a port is already in use, select an available port with `-BackendPort` or `-FrontendPort`, for example:

```powershell
powershell.exe -ExecutionPolicy Bypass -File .\run_project.ps1 -BackendPort 8001 -FrontendPort 5174
```

Only use LAN access on a trusted private network. The current API does not require authentication on every endpoint, so other devices on the network may be able to access or change application data.

### Useful local URLs

- Frontend: `http://localhost:5173`
- API health: `http://127.0.0.1:8000/api/health`
- Alternative health route: `http://127.0.0.1:8000/health`
- Interactive OpenAPI documentation: `http://127.0.0.1:8000/docs`
- OpenAPI JSON schema: `http://127.0.0.1:8000/openapi.json`

The database schema is initialized by the application at startup for local use. Run the backend from its `backend` directory so the default relative SQLite database path is predictable.

## 5. User workflows

### Upload study material

1. Sign in.
2. Open **Study Materials**.
3. Choose a PDF, DOCX, or PPTX file (maximum 25 MB).
4. Optionally enter a subject and unit, and select the material type.
5. Select **Upload Material**.
6. Wait for the status to become **Ready** before generating questions.

Possible statuses are `uploaded`, `processing`, `ready`, and `failed`. If a file fails, check the document status and error message; for a scanned PDF, verify that Tesseract OCR is installed.

### Generate questions

1. Open **Questions**.
2. Select a file whose status is **Ready**.
3. Optionally enter a unit or topic.
4. Choose question type, difficulty, learning goal/Bloom level, marks, and question count.
5. Select **Generate Questions**.
6. Confirm the new items appear in the question list and refer to the selected source file.

Supported question types are MCQ, short answer, long answer, and numerical/problem. Difficulty values are easy, medium, and hard. Bloom levels are remember, understand, apply, analyze, evaluate, and create. The API allows a count from 1 to 20 and marks from 1 to 100.

### Review the question bank

Use the **All**, **Not approved**, and **Approved** filters. Questions may have `pending`, `approved`, `rejected`, or `duplicate` status. The Not approved filter contains every status other than approved. Approve suitable questions before attempting to assemble a paper. The API also exposes a rejection endpoint.

### Build and export a paper

1. Open **Paper Builder**.
2. Enter a unit, total marks, and requested question counts by type.
3. Select **Preview question paper**.
4. Review the selected questions and any warning about missing marks or question counts.
5. Use **Download PDF** or **Download Word** to export.

If the builder reports that there are no matching approved questions, return to **Questions**, review and approve appropriate items, then retry.

## 6. API reference

The API prefix defaults to `/api`. Interactive request schemas and response models are available at `/docs`.

### Health and authentication

- `GET /health` and `GET /api/health` - health status.
- `POST /api/auth/signup` - create a Faculty or Reviewer account; password must be 8-128 characters.
- `POST /api/auth/login` - sign in with email and password; returns a bearer access token.
- `GET /api/auth/me` - return the authenticated user's ID, email, and role.

Passwords are stored as PBKDF2-HMAC-SHA256 hashes. Access tokens are HMAC-signed and expire after eight hours. The frontend keeps the access token in browser local storage and sends it as `Authorization: Bearer <token>`.

### Subjects and study materials

- `GET /api/subjects` - list subjects.
- `POST /api/subjects` - create a subject.
- `GET /api/subjects/{subject_id}` - retrieve a subject.
- `PATCH /api/subjects/{subject_id}` - update a subject.
- `POST /api/documents/upload` - upload a study file as multipart form data.
- `GET /api/documents` - list documents; optional filters include `subject_id`, `unit`, `status`, `skip`, and `limit`.
- `GET /api/documents/{document_id}` - retrieve document metadata, extracted-text availability, and chunk count.
- `GET /api/documents/{document_id}/status` - poll a document's processing status.
- `PATCH /api/documents/{document_id}/status` - update document status.

### Retrieval and question bank

- `POST /api/retrieve` - retrieve relevant chunks, with optional subject, unit, topic, top-k, and minimum-score filters.
- `POST /api/generate` - create and persist questions from ready chunks. Optional `document_id` scopes source material to a single file.
- `GET /api/questions` - list questions; optional filters include `subject_id`, `unit`, and `status`.
- `PUT /api/questions/{question_id}` - update question fields.
- `POST /api/questions/{question_id}/approve` - approve a question; requires a bearer token.
- `POST /api/questions/{question_id}/reject` - reject a question; requires a bearer token.

### Papers and analytics

- `POST /api/papers/assemble` - select approved questions using a blueprint and persist the paper.
- `GET /api/papers/{paper_id}` - retrieve an assembled paper.
- `GET /api/papers/{paper_id}/export?format=pdf` - return a PDF paper.
- `GET /api/papers/{paper_id}/export?format=docx` - return a DOCX paper.
- `GET /api/analytics/dashboard` - return document, question, approval, and paper counts.

**Authorization note:** currently only `/api/auth/me` and the approve/reject actions explicitly require authentication. Other data and mutation endpoints are not consistently protected. The current reviewer dependency accepts Faculty, Reviewer, and Admin roles. Add comprehensive authentication and authorization checks before deploying this API beyond a trusted local environment.

## 7. Data model and local storage

The primary SQLAlchemy entities are:

- **User:** email, password hash, and role.
- **Subject:** subject name, optional code, and description.
- **Document:** filename, subject/unit metadata, processing status, extracted text, and storage path.
- **Chunk:** document-linked text, ordering, source ranges, optional heading metadata, and optional embedding.
- **Question:** question content, type, marks, difficulty, Bloom level, source chunk IDs, and review status.
- **Paper:** blueprint and total marks.
- **PaperQuestion:** ordered relationship between a paper and its selected questions.

By default, the SQLite database file is `backend/rag_question_paper.db` when the backend is started from its directory. Original uploads and generated exports are kept below the configured `STORAGE_ROOT`, which defaults to the repository's `data/` directory. Do not commit local databases, uploaded course material, generated exports, or secret `.env` files.

## 8. Configuration and deployment notes

Backend variables are read from `backend/.env`; see `backend/.env.example`.

- `APP_NAME` - API title.
- `DATABASE_URL` - SQLAlchemy database connection; local default is SQLite.
- `STORAGE_ROOT` - directory for uploads and exports.
- `DEBUG` - FastAPI debug setting; leave disabled in production.
- `CORS_ORIGINS` - comma-separated allowed frontend origins.
- `AUTH_SECRET` - HMAC signing secret; replace the development value with a long random secret.
- `LLM_PROVIDER` - `template` by default, or `openai`.
- `LLM_API_KEY` - required when `LLM_PROVIDER=openai`.
- `LLM_MODEL` - OpenAI model name, default `gpt-4o-mini`.

Frontend configuration is `frontend/.env`; set `VITE_API_BASE_URL=http://localhost:8000/api` for the default local backend. Do not include `/api/v1`.

For production, use a managed database and durable file storage, restrict CORS, set a private signing secret, disable debug mode, protect all sensitive endpoints, and run document processing in a durable worker/queue. The current processor uses in-process FastAPI background tasks and is intended for local development rather than resilient distributed workloads. The one-command launcher binds to all network interfaces for trusted-LAN testing; do not use it on a public network.

The default `template` generation mode is useful for offline testing but produces simple formula-based questions. OpenAI generation requires network access and a valid key. Embedding model setup may download the configured sentence-transformer model; if embedding support is not available, keyword retrieval can still be used.

## 9. Tests and verification

Run the backend test suite from the `backend` directory:

```powershell
.\.venv\Scripts\python.exe -m pytest -q
```

The suite covers health, signup/login and role flow, subjects, document status, ready-document selection, selected-file isolation, generation validation, question approval, approved-only paper assembly, PDF/DOCX export, dashboard analytics, text cleaning, and chunk splitting.

The full suite was run on 20 December 2026: **13 passed**. One Starlette/httpx deprecation warning was reported by the installed test-client dependency.

Build and type-check the frontend:

```powershell
cd "C:\Users\HP\final year project\frontend"
npm run build
```

## 10. Troubleshooting

### `npm` cannot find `package.json`

Run npm commands from the `frontend` directory, not the repository root.

### `pip install -e ".[dev]"` says no `pyproject.toml`

Run Python package commands from `backend`, where `pyproject.toml` lives, or install dependencies with `python -m pip install -r requirements.txt`.

### The frontend says it cannot connect to the server

Start the backend and check `http://127.0.0.1:8000/api/health`. Confirm `frontend/.env` uses `http://localhost:8000/api`. If port 8000 is occupied, stop the other development server or choose another port and update the frontend URL.

### API routes return 404

This project uses the `/api` prefix, not `/api/v1`. Confirm `API_PREFIX` in `backend/.env` and `VITE_API_BASE_URL` in `frontend/.env` match.

### A file remains processing or fails

Check the file's status and error message. Confirm it is a PDF, DOCX, or PPTX and no larger than 25 MB. Scanned PDFs require Tesseract OCR installed on the machine and available on `PATH`.

### No questions are generated

Wait until the selected file is **Ready**. Ensure it contains readable text and choose a unit/topic that occurs in the source material. If the file contains only scanned page images, configure OCR.

### Paper assembly reports no matching questions

Only approved questions can be assembled. Use the Questions page to approve suitable questions, check the paper's unit/type selections, and retry. Review any shortfall warnings in the preview.

### OpenAI generation fails

Verify `LLM_PROVIDER=openai`, set a valid `LLM_API_KEY`, confirm the configured model is available, and restart the backend after changing `.env`. The template provider does not require an API key.

## 11. Project source layout

```text
backend/
  app/
    api/v1/endpoints/       HTTP route handlers
    core/                   Runtime configuration and authentication
    db/                     SQLAlchemy base, models, and sessions
    schemas/                Pydantic API models
    services/
      assembly/             Approved question selection
      chunking/             Heading-aware text chunks
      embeddings/            Local sentence-transformer adapter
      exports/              PDF and DOCX exports
      generation/           Template and OpenAI generation
      ingestion/parsers/    PDF, DOCX, PPTX, and OCR parsing
      question_bank/        Duplicate detection and status helpers
      retrieval/             Hybrid keyword/vector ranking
    workers/                Document processing task
  tests/                    API, full-scenario, and unit tests
frontend/
  src/
    api/                    HTTP client and feature API calls
    components/             Shared layout and reusable UI
    pages/                  Authentication and workflow pages
    styles/                 Theme, responsive rules, and animations
docs/
  project_documentation.md  Editable project manual
  project_documentation.pdf Generated manual
  build_pdf.py              PDF rendering script
data/                       Local uploads and generated exports
run_project.ps1              One-command local launcher
```
