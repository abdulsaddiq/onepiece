# GRAND LINE

A One Piece-inspired AI chatbot and world progression application built with a React + Vite frontend and a Python FastAPI + SQLAlchemy backend.

## Architecture Overview

- **Frontend (`frontend/`)**: React + Vite single-page application running on port `3000` (proxies `/api/*` to `http://localhost:8000` during local development, or targets `VITE_API_BASE_URL` directly).
- **Backend (`backend/`)**: FastAPI (`backend/app/main.py`) with SQLAlchemy (`SQLite` for local dev, `PostgreSQL` via `DATABASE_URL` for production), username-and-password JWT authentication (`email` optional), per-user isolated progression, multimedia uploads, voice STT/TTS, and pluggable AI providers (`gemini`, `ollama`, `mock`).

## Features

- **Username + Password Accounts**: Register, sign in, and maintain isolated bounties, Devil Fruits, Haki, Fighting Styles, conversations, attachments, examinations, arena duels, and Captain's Log entries without requiring an email/Gmail address.
- **Canon Encyclopedias**: 147 Devil Fruits, 6 Haki stages, 9 world power systems, 146 characters, 22 organizations/crews, and 31 locations.
- **Progression & Treasure Chest**: 18 unlockable powers unlocked via 5-question Marine examinations (passing at 3/5), 3-slot active loadout (`devil_fruit`, `haki`, `other`), sealing/recovery, and server-validated Wanted Poster achievements.
- **Den Den Mushi AI Chat & Multimedia**: 20 equipped-power AI abilities, Markdown rendering with code-block copy, stop generation, regenerate, inline edit & resend, attachment uploads (images, video frames, audio, PDF/TXT/DOCX/CSV/XLSX), and optional local Faster-Whisper / Piper voice features.
- **Battle Arena**: Turn-based combat duels with difficulty tiers, stamina, equipped Devil Fruit/Haki/Style actions, and AI matchup analysis.

## Local Setup

### 1. Backend (FastAPI)

```bash
cd backend
python -m venv .venv
source .venv/bin/activate        # On Windows PowerShell: .venv\Scripts\Activate.ps1
python -m pip install -r requirements.txt
cp .env.example .env             # On Windows: copy .env.example .env
python -m uvicorn app.main:app --reload --port 8000
```

Interactive API docs: `http://localhost:8000/docs`

### 2. Frontend (React + Vite)

From the repository root (or inside `frontend/`):

```bash
npm install
npm run dev
```

Open `http://localhost:3000`. Leave `VITE_API_BASE_URL` unset in `frontend/.env` to use the built-in `/api` proxy to `http://localhost:8000`.

### 3. Running Backend Tests

```bash
cd backend
python -m unittest discover -s tests
```

## Safe Database Migrations & Deployment

Never delete or reset an existing database automatically. Use the documented manual utilities (`--dry-run` first) and see [`backend/DEPLOYMENT.md`](backend/DEPLOYMENT.md) for Cloud Run + Cloud SQL + GCS details:

- Upgrade legacy schemas safely: `python backend/scripts/migrate_schema_multiuser.py --database-url sqlite:///./backend/grand_line.db --dry-run`
- Copy SQLite to PostgreSQL: `python backend/scripts/migrate_sqlite_to_postgres.py --source-sqlite sqlite:///./backend/grand_line.db --target-postgres "<POSTGRES_URL>" --dry-run`
