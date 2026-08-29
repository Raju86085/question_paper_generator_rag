# RAG-Based Question Paper Generator

This repository is structured as a modular final-year project built with a FastAPI backend and React frontend.

## Repository layout

```text
backend/
  app/
    api/v1/endpoints/        # FastAPI request handlers
    core/                    # Configuration, security, logging, exceptions
    db/                      # Database session, models, repositories
    schemas/                 # Pydantic request and response models
    services/                # RAG pipeline and business logic
      ingestion/parsers/     # PDF, DOCX, PPTX, and OCR extraction
      chunking/              # Text splitting and heading context
      embeddings/            # Batch embedding and indexing
      retrieval/             # Vector, BM25, and hybrid retrieval
      generation/prompts/    # LLM question generation and prompts
      question_bank/         # Deduplication and review workflow
      assembly/              # Blueprint-based paper selection
      exports/templates/     # PDF, DOCX, and answer-key export
      analytics/             # Dashboard metrics and activity logging
    integrations/            # Replaceable LLM, vector-store, and storage adapters
    workers/                 # Background document and export jobs
  alembic/                   # Database migrations
  scripts/                   # Seed, re-chunk, and re-index scripts
  tests/                     # API, integration, unit tests, and fixtures

frontend/
  src/
    app/                     # Application bootstrapping and providers
    api/                     # Backend client functions
    components/              # Shared UI, forms, and layout components
    features/                # Auth, documents, generation, question bank, papers,
                             # subjects, and dashboard workflows
    hooks/, lib/, pages/, routes/, styles/, types/

docs/                        # Architecture, API, evaluation, and report material
infra/                       # Docker and Nginx deployment configuration
data/                        # Ignored local uploads, exports, and vector-store data
```

## Run locally

Backend requirements: Python 3.11+.

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1
python -m pip install -e ".[dev]"
Copy-Item .env.example .env
uvicorn app.main:app --reload --port 8000
```

Frontend requirements: Node.js 18+.

```powershell
cd frontend
npm install
npm run dev
```

Set `LLM_PROVIDER=openai` and `LLM_API_KEY` in `backend/.env` to use OpenAI. The default `template` provider works without an API key and is intended for local development. Always replace `AUTH_SECRET` before deployment.

## Implemented workflow

1. Sign up or sign in through the frontend.
2. Upload PDF, DOCX, or PPTX study material.
3. Generate grounded questions from ready source chunks.
4. Review questions through `/api/questions`, then approve or reject them with a bearer token.
5. Assemble an approved question paper at `/api/papers/assemble`.
6. Download the assembled paper as PDF or DOCX.
7. Read dashboard counts from `/api/analytics/dashboard`.

The backend currently creates tables automatically on startup for local development. Add an Alembic migration before deploying against an existing production database.

The `services` layer follows the eight modules in the project brief, while `integrations` keeps provider-specific implementations (for example, OpenAI versus Ollama or Chroma versus FAISS) separate from core logic.
