#!/usr/bin/env bash
# One-command local demo: build frontend (if needed) and serve API + UI on http://127.0.0.1:8000
set -euo pipefail
cd "$(dirname "$0")/.."
if command -v uv >/dev/null; then
  (cd backend && uv sync --frozen)
elif [ ! -x backend/.venv/bin/uvicorn ]; then
  echo "Cần cài uv để khởi tạo môi trường Python. Xem README.md." >&2
  exit 1
fi
# Rebuild if the sources, lockfile or browser token changed after the last build.
bundle=frontend/dist/index.html
if [ ! -f "$bundle" ] || [ frontend/.env -nt "$bundle" ] ||
   [ frontend/.env.local -nt "$bundle" ] || [ frontend/package-lock.json -nt "$bundle" ] ||
   [ -n "$(find frontend/src frontend/public frontend/index.html frontend/vite.config.ts -newer "$bundle" -print -quit)" ]; then
  (cd frontend && npm ci && npm run build)
fi
PORT="${PORT:-8000}"
if python3 -c "import socket,sys;s=socket.socket();sys.exit(0 if s.connect_ex(('127.0.0.1',$PORT))==0 else 1)"; then
  echo "Cổng $PORT đang bị chiếm (có thể app đã chạy sẵn: mở http://127.0.0.1:$PORT)." >&2
  echo "Chạy cổng khác bằng PORT=8001 scripts/run_demo.sh" >&2
  exit 1
fi
echo "Mở http://127.0.0.1:$PORT  (Ctrl+C để dừng)"
cd backend && exec .venv/bin/uvicorn app.main:app --host "${HOST:-127.0.0.1}" --port "$PORT"
