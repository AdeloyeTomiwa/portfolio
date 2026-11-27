#!/bin/sh
# Container entrypoint: apply database migrations, then serve the API.
#   PORT               port to listen on (Render/Railway set it; default 8000)
#   WEB_CONCURRENCY    uvicorn workers (default 1: rate limits are kept in process memory)
#   FORWARDED_ALLOW_IPS  proxies whose X-Forwarded-* headers are trusted (default: any, which is
#                      right when the container is only reachable through the host's proxy)
set -eu

echo "Running database migrations..."
alembic upgrade head

echo "Starting API on port ${PORT:-8000}"
exec uvicorn app.main:app \
    --host 0.0.0.0 \
    --port "${PORT:-8000}" \
    --workers "${WEB_CONCURRENCY:-1}" \
    --proxy-headers \
    --forwarded-allow-ips "${FORWARDED_ALLOW_IPS:-*}" \
    --no-server-header
