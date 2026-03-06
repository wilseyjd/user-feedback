# Feedback Hub — Backend

FastAPI backend for the Feedback Hub application.

## Setup

### Prerequisites
- Python 3.11+
- PostgreSQL (via Supabase recommended)

### Install

```bash
pip install -e ".[dev]"
```

### Environment

Copy `.env.example` to `.env` and fill in your values:

```bash
cp .env.example .env
```

Required variables:
- `DATABASE_URL` — PostgreSQL connection string (`postgresql+asyncpg://...`)
- `JWT_SECRET` — At least 256-bit random secret
- `RESEND_API_KEY` — From [resend.com](https://resend.com)
- `EMAIL_FROM` — Verified sender email
- `APP_URL` — Frontend URL (e.g., `https://your-app.vercel.app`)

### Database

Run migrations:
```bash
alembic upgrade head
```

### Development

```bash
uvicorn app.main:app --reload
```

API docs available at `http://localhost:8000/docs` (development mode only).

### Tests

```bash
pytest
```

## Architecture

- **FastAPI** — async web framework
- **SQLAlchemy 2.0 async** — ORM with asyncpg driver
- **Alembic** — database migrations
- **Resend** — transactional email
- **slowapi** — rate limiting
- **python-jose** — JWT signing/verification

## Security

- Magic link tokens stored as SHA-256 hash only
- JWT includes `jti` claim; blocklisted on logout
- All secrets via environment variables
- Markdown sanitized on save (bleach) and render (DOMPurify on client)
- Least-privilege DB role for application queries

## JWT Secret Rotation

Rotate every 90 days:
1. Generate new secret: `python -c "import secrets; print(secrets.token_hex(32))"`
2. Update `JWT_SECRET` in Railway environment variables
3. All existing sessions will fail — users re-authenticate via magic link

This is acceptable given the passwordless auth model.
