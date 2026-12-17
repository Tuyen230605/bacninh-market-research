# Multi-stage image: build frontend, then serve API + SPA from one uvicorn process.
# Note: authored per TECH §12 but not executed on the development machine (no Docker available there).
FROM node:22-slim AS web
WORKDIR /app/frontend
COPY frontend/package.json frontend/package-lock.json ./
RUN npm ci
COPY frontend/ ./
ARG VITE_WEMAP_ACCESS_TOKEN=""
ARG VITE_WEMAP_STYLE=""
RUN npm run build

FROM python:3.13-slim
COPY --from=ghcr.io/astral-sh/uv:latest /uv /usr/local/bin/uv
WORKDIR /app/backend
COPY backend/pyproject.toml backend/uv.lock ./
RUN uv sync --frozen --no-dev --no-install-project
COPY backend/app ./app
COPY --from=web /app/frontend/dist /app/frontend/dist
COPY data/processed /app/data/processed
COPY data/metadata /app/data/metadata
RUN useradd -r app && chown -R app /app
USER app
EXPOSE 8000
HEALTHCHECK CMD python -c "import urllib.request;urllib.request.urlopen('http://127.0.0.1:8000/api/v1/health')"
CMD [".venv/bin/uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000"]
