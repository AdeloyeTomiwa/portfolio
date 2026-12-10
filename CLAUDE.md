# CLAUDE.md

Portfolio for **Adeloye Oreoluwa Oluwatomiwa**, Technical Lead & Full-Stack Engineer (Lagos).
Spec: `docs/PRD.md`. Content source: the latest CV, mirrored in `backend/app/seed.py` (CV wins over
the PRD: Cryptware Tech Lead Jun 2026–present; Crestbeam ended May 2026). Layout modelled on
mrbayo.dev, but accent is deep teal `#0F766E` (never maroon). App screenshots: frontend/public/work.

## Stack
- **frontend/**: React 19, Vite, TypeScript 5.9 (strict), Tailwind CSS v4, React Router, TanStack
  Query, React Hook Form + Zod, react-helmet-async, simple-icons; Vitest + Testing Library, Playwright + axe.
  (TS pinned to 5.9 because typescript-eslint does not support TS 7 yet.)
- **backend/**: Python 3.12+, FastAPI, SQLAlchemy 2, Alembic, Pydantic v2 + pydantic-settings,
  passlib[bcrypt] (bcrypt pinned 4.0.1), python-jose (JWT), slowapi, httpx, pytest, ruff.
- **DB**: SQLite locally, Postgres in compose/prod. Deploy: docs/DEPLOY.md (backend/Dockerfile).

## Layout
```
frontend/src/   pages/  components/  lib/api.ts (fetch wrapper)  index.css (@theme tokens)
backend/app/    main.py (create_app)  core/ (config, database)  api/router.py + api/routes/*
                models/ (SQLAlchemy, Base in base.py)  schemas/ (Pydantic)  services/ (logic)
backend/app/seed.py  CV content (single source for seed data)
backend/alembic/  migrations       backend/tests/  pytest (conftest migrates a temp SQLite)
docs/           PRD.md, CV.pdf     docker-compose.yml  postgres + backend + frontend
```

## Rules
- TypeScript `strict`, no `any`; Python type hints everywhere (ruff `ANN` enforces it).
- Lint/format must pass before commit: ESLint + Prettier (frontend), Ruff check + format (backend).
- All API routes live under `/api/v1`. Routes stay thin; DB queries go in `app/services`.
- Public reads: only `visible` rows, sorted by `order` (experience: newest first by date);
  `Cache-Control: public, max-age=300` via `public_cache` dep. CORS = `FRONTEND_ORIGINS` only.
- Admin (`/api/v1/admin/*`): every route depends on `get_current_admin` (Bearer access JWT).
  Refresh JWT is an httpOnly/Secure/SameSite=Strict cookie on `/api/v1/auth`. Logout or password
  reset bumps `AdminUser.token_version`, revoking all tokens. Login: 5/min/IP (slowapi).
  New editable resources: add one line to the `_crud_router` loop in `api/routes/admin.py`.
  Services raise `NotFoundError`/`ConflictError`/`InvalidDataError` -> 404/409/422 in main.py.
- Contact (`POST /contact`): honeypot `website_url` -> silent 201, nothing saved; Turnstile via
  `get_turnstile_verifier` (skipped if TURNSTILE_SECRET empty); 5/hour/IP; IP stored only as
  HMAC-SHA256. Emails go through `services/email.py` `EmailSender` as background tasks;
  tests override `get_email_sender` / `get_turnstile_verifier` - never call real services.
- Uploads (`POST /admin/uploads`): type from magic bytes AND extension (must agree), 5 MB cap,
  random names. `services/storage.py` `FileStorage`: Cloudinary REST (images get f_auto,q_auto;
  PDFs go to /raw) or LocalStorage served at `/api/v1/media`. "Download CV" must link to
  `GET /api/v1/cv` (302 + counts `Profile.cv_downloads`), never to `cv_url` directly.
- SQL only through the SQLAlchemy ORM. Every schema change gets an Alembic migration; review
  autogenerate output and use `sa.true()/sa.false()/sa.func.now()` defaults (SQLite + Postgres).
- Public content comes from the API, never hard-coded in React (PRD FR-1).
- SEO: every page renders `<Seo>`. `npm run build` pre-renders / and /projects/* with Chrome
  (scripts/postbuild.mjs, needs the API) + sitemap/robots; host SPA fallback = /app-shell.html.
  That HTML is hydrated: no `useId` on public pages (stable ids; the build fails on baked ones),
  `isPrerendering()` guards what must not be baked in (email, animations, JS-only state).
- UI: follow docs/STYLE.md. Use tokens (`bg-canvas`, `text-ink-3`, `bg-accent`, `shadow-card`...)
  and `components/ui`; no raw hex in components. Check new pieces on `/styleguide`.
- Secrets only in env vars (update the `.env.example` files). Tests with every backend change (70%+).
- WCAG 2.1 AA (visible focus, reduced motion). Small Conventional Commits (`feat:`, `fix:`...).

## Run locally (Windows PowerShell; use `source .venv/bin/activate` on macOS/Linux)
Backend (http://localhost:8000, docs at /docs):
```
cd backend
python -m venv .venv; .\.venv\Scripts\Activate.ps1
pip install -e ".[dev]"; copy .env.example .env
alembic upgrade head
python -m app.seed        # idempotent; --update overwrites, --prune hides rows not in seed
python -m app.create_admin  # owner login from ADMIN_EMAIL / ADMIN_PASSWORD
uvicorn app.main:app --reload
```
Frontend (http://localhost:5180, proxies /api to :8000):
```
cd frontend
npm install; npm run dev
```
Everything in Docker (Postgres + API + web): `docker compose up --build` (migrates + seeds on start).
Compose Postgres is on host port **5433** (a native Postgres owns 5432).

## Checks
- Backend: `ruff check . ; ruff format --check . ; pytest` (TEST_DATABASE_URL = Postgres)
- Frontend: `npm run lint ; npm run format:check ; npm test ; npm run build ; npm run test:e2e`
  (e2e = Playwright smoke + axe on dist/, API up). CI: .github/workflows/ci.yml. `pre-commit install`.
