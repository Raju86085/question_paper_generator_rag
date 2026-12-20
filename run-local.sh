#!/usr/bin/env bash
set -euo pipefail
PROJECT_DIR="$(cd -- "$(dirname -- "${BASH_SOURCE[0]}")" && pwd)"
if [[ ! -x "$PROJECT_DIR/backend/.venv/bin/python" || ! -d "$PROJECT_DIR/frontend/node_modules" ]]; then
  echo "Install backend dependencies in backend/.venv and run npm install in frontend first."
  exit 1
fi
cleanup() {
  kill "${API_PID:-}" "${UI_PID:-}" 2>/dev/null || true
}
trap cleanup EXIT INT TERM
(
  cd "$PROJECT_DIR/backend"
  DEBUG=true .venv/bin/python -m uvicorn app.main:app --host 127.0.0.1 --port 8000
) &
API_PID=$!
(
  cd "$PROJECT_DIR/frontend"
  CHOKIDAR_USEPOLLING=true CHOKIDAR_INTERVAL=1000 npm run dev -- --host 127.0.0.1 --port 5173 --strictPort
) &
UI_PID=$!
echo "ExamForge: http://localhost:5173"
echo "API documentation: http://localhost:8000/docs"
wait -n "$API_PID" "$UI_PID"
