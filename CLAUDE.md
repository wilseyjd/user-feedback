# CLAUDE.md

This file provides guidance to Claude Code (claude.ai/code) when working with code in this repository.

## Commands

### Backend
```bash
cd backend
pip install -e ".[dev]"           # install with dev deps
alembic upgrade head               # run migrations
uvicorn app.main:app --reload      # start dev server (http://localhost:8000)

# Testing — requires a live PostgreSQL DB (SQLite not supported)
TEST_DATABASE_URL="postgresql+asyncpg://user:pass@host:5432/feedback_hub_test" pytest
pytest tests/test_auth.py::test_health   # run a single test

ruff check app/                    # lint
ruff format app/                   # format
```

### Frontend
```bash
cd frontend
npm install
npm run dev     # http://localhost:5173
npm run build
npm run lint
```

### Required environment variables (backend `.env`)
- `DATABASE_URL` — `postgresql+asyncpg://...`
- `JWT_SECRET` — 256-bit random hex
- `RESEND_API_KEY` — from resend.com
- `EMAIL_FROM` — verified sender address
- `APP_URL` — frontend origin (controls CORS)

## Architecture

### Overview
Multi-tenant feedback board. Users submit feedback for registered **Apps**; they vote, watch, and comment. Admins manage status, priority, merges, and archiving via a separate admin panel.

### Backend (`backend/app/`)
Router → Service → SQLAlchemy model pattern. All DB access is async via `asyncpg`.

- **`main.py`** — app factory; registers CORS (only `settings.app_url`), `SecurityHeadersMiddleware`, slowapi rate limiter, and all routers under `/api/v1`. Swagger docs only served in `environment=development`.
- **`config.py`** — single `Settings` object via pydantic-settings; loaded from `.env`.
- **`database.py`** — async engine + `get_db` session dependency.
- **`dependencies.py`** — three auth guards:
  - `get_current_user` → `User | None` (optional auth)
  - `require_user` → `User` or 401
  - `require_admin` → `User` or 403
- **`routers/`** — one file per resource (`auth`, `apps`, `feedback`, `votes`, `watches`, `comments`, `users`, `admin`).
- **`services/`** — business logic; routers call services, not models directly.
- **`models/`** — SQLAlchemy 2.0 mapped classes. PostgreSQL-native enum types (`category_enum`, `status_enum`, `priority_enum`) are declared with `create_type=False` on models because Alembic creates them in the migration.
- **`schemas/`** — Pydantic v2 request/response models.

### Auth flow
1. `POST /api/v1/auth/magic-link/request` — generates a `secrets.token_urlsafe(32)` token, stores its SHA-256 hash in `magic_link_tokens`, sends email via Resend.
2. `POST /api/v1/auth/magic-link/verify` — hashes the submitted token, looks it up, marks `used_at`, upserts user, returns a signed JWT (HS256, 7-day expiry, includes `jti`).
3. Every authenticated request: `dependencies.py` decodes JWT, checks `jti` against `token_blocklist`, loads user and checks `is_deleted`.
4. Logout blocklists the `jti`.

### Vote system
- Each user has a `total_votes_allocated` budget (default 10); available votes = budget minus active votes.
- Submitting feedback auto-votes for the item (vote_count starts at 1).
- On status change to `completed` or `wont_fix` (terminal), votes are returned to voters and transactional emails are sent (celebration for `completed`, refund notice for `wont_fix`).

### Frontend (`frontend/src/`)
- **`api/client.ts`** — axios instance pointed at `VITE_API_URL`; request interceptor attaches `Authorization: Bearer <token>` from localStorage; response interceptor clears token on 401.
- **`store/authStore.ts`** — Zustand store with localStorage persistence for `token` and `hasSeenWelcome`. `user` object is not persisted (re-fetched on load).
- **`App.tsx`** — all routes. Admin routes are under `/admin/*`. Auth callback is `/auth/callback` (magic link lands here with `?token=`).
- **`hooks/`** — `useAuth`, `useFeedback`, `useSimilarItems`, `useVoteBalance` encapsulate API calls and state.
- **`pages/`** — one component per route. Admin pages in `pages/admin/`.
- **`components/`** — organised by domain: `feedback/`, `voting/`, `watching/`, `comments/`, `admin/`, `layout/`, `common/`, `modals/`.

### Testing notes
- Tests use a real PostgreSQL DB — the `conftest.py` `setup_db` fixture runs `create_all` / `drop_all` around each test, so the schema is rebuilt fresh every test.
- The `client` fixture overrides `get_db` with a test session so all DB calls share a transaction that can be inspected.
- No frontend test framework is currently set up.

### Migrations
Single Alembic migration (`0001_initial_schema.py`) creates all tables and PostgreSQL enum types. Adding a new column: create a new migration file (`alembic revision --autogenerate -m "description"`), don't edit the initial one.
