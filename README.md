# RAG-Based Question Paper Generator

A web application for uploading course material, generating source-grounded questions, reviewing questions, and assembling exam papers.

## Documentation

- [Complete project documentation (PDF)](docs/project_documentation.pdf)
- [Editable documentation source (Markdown)](docs/project_documentation.md)

## Project structure

```text
backend/
  app/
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
