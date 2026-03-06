# Feedback Hub

Multi-tenant feedback board. Users submit feedback for registered apps, vote, watch, and comment. Admins manage status, priority, merges, and archiving.

## Local Development

### Prerequisites

- Python 3.11+
- Node.js 20+
- PostgreSQL running locally (SQLite is not supported)

---

### 1. Backend

```bash
cd backend

# Install dependencies
pip install -e ".[dev]"

# Set up environment
cp .env.example .env
# Then edit .env with your values (see below)

# Run migrations
alembic upgrade head

# Start dev server
uvicorn app.main:app --reload
# → http://localhost:8000
# → Swagger UI: http://localhost:8000/docs (dev mode only)
```

**Required `.env` variables:**

| Variable | Description |
|---|---|
| `DATABASE_URL` | `postgresql+asyncpg://user:pass@localhost:5432/feedback_hub` |
| `JWT_SECRET` | 256-bit random hex: `python -c "import secrets; print(secrets.token_hex(32))"` |
| `RESEND_API_KEY` | From [resend.com](https://resend.com) |
| `EMAIL_FROM` | Verified sender email address |
| `APP_URL` | Frontend origin — `http://localhost:5173` for local dev |
| `ENVIRONMENT` | Set to `development` to enable Swagger UI |

---

### 2. Frontend

```bash
cd frontend

# Install dependencies
npm install

# Set up environment
cp .env.example .env.local
# Set VITE_API_URL=http://localhost:8000/api/v1

# Start dev server
npm run dev
# → http://localhost:5173
```

---

### 3. Running Tests

Tests require a **separate** PostgreSQL test database (schema is created/dropped automatically per test):

```bash
cd backend

TEST_DATABASE_URL="postgresql+asyncpg://user:pass@localhost:5432/feedback_hub_test" pytest

# Run a single test
TEST_DATABASE_URL="postgresql+asyncpg://user:pass@localhost:5432/feedback_hub_test" pytest tests/test_auth.py::test_health
```

---

### 4. Linting

```bash
# Backend
cd backend
ruff check app/
ruff format app/

# Frontend
cd frontend
npm run lint
```

---

### Notes

- **Magic link emails** are sent via Resend. In local dev, check the Resend dashboard to retrieve the magic link, or temporarily log the token for testing.
- **Swagger docs** are only available when `ENVIRONMENT=development` is set in `.env`.
- **Test DB** does not need migrations run manually — the test suite builds and tears down the schema on its own.
