# Production image for the API (Render, Railway, Fly, any container host).
#   docker build -t portfolio-api backend
#   docker run -p 8000:8000 -e DATABASE_URL=... -e JWT_SECRET=... -e ENVIRONMENT=production portfolio-api
# Development uses Dockerfile.dev (docker-compose).

# --- build: install the app and its dependencies into a virtualenv -----------------------
FROM python:3.12-slim AS build

ENV PIP_NO_CACHE_DIR=1 \
    PIP_DISABLE_PIP_VERSION_CHECK=1

RUN python -m venv /opt/venv
ENV PATH="/opt/venv/bin:$PATH"

WORKDIR /src
# Dependencies first, so code changes don't reinstall them.
COPY pyproject.toml ./
RUN mkdir app && touch app/__init__.py && pip install . && pip uninstall -y portfolio-api
COPY app ./app
RUN pip install --no-deps .

# --- runtime: just Python, the virtualenv and the migration files ------------------------
FROM python:3.12-slim AS runtime

ENV PYTHONDONTWRITEBYTECODE=1 \
    PYTHONUNBUFFERED=1 \
    PATH="/opt/venv/bin:$PATH" \
    ENVIRONMENT=production \
    UPLOAD_DIR=/app/uploads \
    PORT=8000

RUN groupadd --system --gid 10001 app \
    && useradd --system --uid 10001 --gid app --home-dir /app --shell /usr/sbin/nologin app

WORKDIR /app
COPY --from=build /opt/venv /opt/venv
COPY --chown=app:app alembic.ini ./
COPY --chown=app:app alembic ./alembic
COPY --chown=app:app scripts/start.sh ./start.sh
# Local-disk uploads only when CLOUDINARY_URL is unset (not recommended in production).
RUN chmod 0755 start.sh && mkdir -p /app/uploads && chown app:app /app/uploads

USER app
EXPOSE 8000

HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
    CMD python -c "import os, urllib.request; urllib.request.urlopen(f'http://127.0.0.1:{os.environ.get(\"PORT\", \"8000\")}/api/v1/health/live', timeout=4)"

CMD ["./start.sh"]
