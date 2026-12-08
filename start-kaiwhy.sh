#!/usr/bin/env bash
set -euo pipefail

PROJECT_DIR="/Volumes/4T M2 SSD/AI Native Company OS/Kai_Why"
OLLAMA_MODELS_DIR="/Volumes/4T M2 SSD/小王子專屬助理/local_models/user-cache/ollama/models"

cd "$PROJECT_DIR"

echo "1) Checking external SSD Ollama..."
if ! curl -s http://127.0.0.1:11434/api/tags >/dev/null 2>&1; then
  OLLAMA_MODELS="$OLLAMA_MODELS_DIR" ollama serve >/tmp/kaiwhy-ollama.log 2>&1 &
  sleep 2
fi

echo "2) Starting KaiWhy Local AI Backend (port 8787)..."
if ! curl -s http://127.0.0.1:8787/api/health >/dev/null 2>&1; then
  server/.venv/bin/uvicorn server.main:app --host 0.0.0.0 --port 8787 >/tmp/kaiwhy-backend.log 2>&1 &
  sleep 2
fi

echo "3) Starting KaiWhy Web/PWA Frontend (port 5173)..."
echo "   Open: http://localhost:5173/"
npm run dev -- --port 5173 --host
