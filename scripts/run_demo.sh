#!/usr/bin/env bash
# One-command local demo: build frontend (if needed) and serve API + UI on http://127.0.0.1:8000
set -euo pipefail
cd "$(dirname "$0")/.."
(cd backend && uv sync --frozen 2>/dev/null || uv sync)
if [ ! -f frontend/dist/index.html ]; then (cd frontend && npm ci && npm run build); fi
PORT="${PORT:-8000}"
if python3 -c "import socket,sys;s=socket.socket();sys.exit(0 if s.connect_ex(('127.0.0.1',$PORT))==0 else 1)"; then
  echo "Cổng $PORT đang bị chiếm (có thể app đã chạy sẵn: mở http://127.0.0.1:$PORT)." >&2
  echo "Dừng tiến trình cũ:  pkill -f 'uvicorn app.main:app'   hoặc chạy cổng khác:  PORT=8001 scripts/run_demo.sh" >&2
  exit 1
fi
echo "Mở http://127.0.0.1:$PORT  (Ctrl+C để dừng)"
cd backend && exec .venv/bin/uvicorn app.main:app --host "${HOST:-127.0.0.1}" --port "$PORT"
