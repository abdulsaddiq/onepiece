# GRAND LINE — Public Deployment Guide

## Architecture Overview

The frontend (`frontend/`) and backend (`backend/`) are independently deployable:

- **Frontend (React + Vite)**: Built as static assets (`npm run build`) and configured at build time via `VITE_API_BASE_URL=https://YOUR-CLOUD-RUN-URL`.
- **Backend (FastAPI on Google Cloud Run)**: Containerized via `backend/Dockerfile`, listening on `$PORT` (`8080` default) with health checks at `/healthz` and `/api/health`.
- **Database**: SQLite for local development (`DATABASE_URL=sqlite:///./grand_line.db`), PostgreSQL (e.g., Cloud SQL for PostgreSQL) for production via `DATABASE_URL`.
- **Attachment Storage**: Local `uploads/` directory (`STORAGE_BACKEND=local`) for development; Google Cloud Storage (`STORAGE_BACKEND=gcs`) for production.

---

## Production Environment Variables (Backend)

Configure secrets via Google Secret Manager / Cloud Run environment variables (never commit `.env` or hardcode secrets):

| Variable | Example / Default | Purpose |
| --- | --- | --- |
| `ENVIRONMENT` | `production` | Runtime mode indicator |
| `AI_PROVIDER` | `gemini` | Active AI backend (`gemini`, `ollama`, or `mock`) |
| `GEMINI_API_KEY` | *(Secret Manager)* | Google Gemini API key (required when `AI_PROVIDER=gemini`) |
| `GEMINI_MODEL` | `gemini-2.5-flash` | Gemini model ID |
| `DATABASE_URL` | `postgresql+psycopg://USER:PASS@/grandline?host=/cloudsql/PROJECT:REGION:INSTANCE` | PostgreSQL connection URI |
| `STORAGE_BACKEND` | `gcs` | `local` for dev, `gcs` for Cloud Run |
| `GCS_BUCKET_NAME` | `grand-line-attachments` | Target GCS bucket when `STORAGE_BACKEND=gcs` |
| `GCS_PREFIX` | `attachments` | Object prefix inside the bucket |
| `CORS_ORIGINS` | `https://your-frontend.example.com` | Comma-separated allowed browser origins (do not use `*` in production) |
| `JWT_SECRET_KEY` | *(Secret Manager)* | Strong random secret used to sign JWT auth tokens |
| `JWT_EXPIRE_MINUTES` | `10080` | JWT expiration duration in minutes (default 7 days) |
| `RATE_LIMIT_ENABLED` | `true` | Enable per-IP/user rate limits on auth, chat, and battle |
| `MAX_REQUEST_BODY_BYTES` | `115343360` | Maximum HTTP request payload size (110 MB) |
| `MAX_CHAT_MESSAGE_CHARS` | `16000` | Maximum chat prompt length |
| `MAX_ATTACHMENTS_PER_UPLOAD` | `10` | Maximum files per upload/message |

---

## Safe Database Migration Strategy

1. **Upgrade existing schema (SQLite or PostgreSQL)** safely without overwriting records:
   ```bash
   python scripts/migrate_schema_multiuser.py --database-url sqlite:///./grand_line.db --dry-run
   python scripts/migrate_schema_multiuser.py --database-url sqlite:///./grand_line.db
   ```
2. **Copy SQLite → PostgreSQL** (`--dry-run` first):
   ```bash
   python scripts/migrate_sqlite_to_postgres.py \
     --source-sqlite sqlite:///./grand_line.db \
     --target-postgres "postgresql+psycopg://USER:PASS@HOST:5432/grandline" \
     --dry-run
   python scripts/migrate_sqlite_to_postgres.py \
     --source-sqlite sqlite:///./grand_line.db \
     --target-postgres "postgresql+psycopg://USER:PASS@HOST:5432/grandline"
   ```
3. Note: If local attachments stored in `uploads/` are needed in Cloud Run, upload them to the GCS bucket and update `attachments.storage_path` to `gs://<GCS_BUCKET_NAME>/<GCS_PREFIX>/<media_type>/<stored_filename>`.

---

## Multi-User Isolation & Production Security Checklist

- Accounts register and sign in with a unique username and password (`email` is optional and nullable). Every authenticated route enforces Bearer JWT verification (`Authorization: Bearer <token>`) and scopes `inventory`, `chat_conversations`, `chat_messages`, `attachments`, `examination_attempts`, `adventure_events`, `battle_history`, and `battle_duels` to `current_user.id`.
- Ensure `JWT_SECRET_KEY` is set in Secret Manager before deploying so sessions survive container restarts across Cloud Run instances.
- Note: Legacy passwordless `"Straw Voyager"` rows or older NOT NULL email schemas can be safely upgraded with `--dry-run` first using `python scripts/migrate_schema_multiuser.py`; legacy accounts must have a password set before logging in via `/api/auth/login`.

