# Oluwatomiwa Adeloye — Portfolio

Personal portfolio of **Adeloye Oreoluwa Oluwatomiwa**, Full Stack Software Engineer based in Lagos.
A React + TypeScript single-page site backed by a FastAPI service, built as a working example of the
stack on the CV.

| Part | Tech |
| --- | --- |
| `frontend/` | React, Vite, TypeScript, Tailwind CSS, React Router, TanStack Query |
| `backend/` | Python, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2 |
| Database | PostgreSQL (SQLite for quick local runs) |

## Quick start (Docker)

```bash
docker compose up --build
```

- Site: http://localhost:5180
- API: http://localhost:8000/api/v1/health
- API docs: http://localhost:8000/docs

## Run without Docker

**Backend** (Python 3.12+)

```powershell
cd backend
python -m venv .venv
.\.venv\Scripts\Activate.ps1        # macOS/Linux: source .venv/bin/activate
pip install -e ".[dev]"
copy .env.example .env              # macOS/Linux: cp .env.example .env
alembic upgrade head
uvicorn app.main:app --reload
```

**Frontend** (Node 20+), in a second terminal

```bash
cd frontend
npm install
npm run dev
```

Open http://localhost:5180. The page shows **API ok** when the backend is reachable.

## Checks

```bash
# backend/
ruff check . && ruff format --check . && pytest
# frontend/
npm run lint && npm run format:check && npm run build
```

## Docs

- Product requirements: [docs/PRD.md](docs/PRD.md)
- Project conventions: [CLAUDE.md](CLAUDE.md)

## Deployment

Production runs on Netlify (website and admin; proxies `/api` to the API), Render (API,
`backend/Dockerfile`) and Neon (Postgres).
Step-by-step setup: [docs/DEPLOY.md](docs/DEPLOY.md). Before sharing the link: [docs/LAUNCH.md](docs/LAUNCH.md).
