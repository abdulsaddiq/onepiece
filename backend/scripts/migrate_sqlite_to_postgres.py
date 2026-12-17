"""Manual one-time SQLite-to-PostgreSQL migration utility for GRAND LINE.

Usage:
    python scripts/migrate_sqlite_to_postgres.py \
        --source-sqlite sqlite:///./grand_line.db \
        --target-postgres postgresql+psycopg://USER:PASS@HOST:5432/grandline \
        --dry-run

Remove `--dry-run` to execute the copy. This script NEVER modifies or deletes
the source SQLite database and refuses to write into non-empty target tables.
"""

import argparse
from pathlib import Path
import sys

from sqlalchemy import create_engine, func, select, text
from sqlalchemy.orm import Session

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.database import Base, normalize_database_url  # noqa: E402
from app.models import (  # noqa: E402
    AdventureEvent,
    Attachment,
    BattleDuel,
    BattleHistory,
    ChatConversation,
    ChatMessage,
    ExaminationAttempt,
    Inventory,
    User,
)

MODEL_ORDER = [
    User,
    Inventory,
    ChatConversation,
    ChatMessage,
    Attachment,
    ExaminationAttempt,
    AdventureEvent,
    BattleHistory,
    BattleDuel,
]


def _row_to_dict(model, row) -> dict:
    return {col.name: getattr(row, col.name) for col in model.__table__.columns}


def migrate(source_url: str, target_url: str, dry_run: bool = True) -> dict[str, int]:
    src_norm = normalize_database_url(source_url)
    dst_norm = normalize_database_url(target_url)
    if not src_norm.startswith("sqlite"):
        raise ValueError("Source URL must be a SQLite database.")
    if not dst_norm.startswith("postgresql"):
        raise ValueError("Target URL must be a PostgreSQL database.")

    src_engine = create_engine(src_norm, connect_args={"check_same_thread": False})
    dst_engine = create_engine(dst_norm, pool_pre_ping=True)

    counts: dict[str, int] = {}
    with Session(src_engine) as src_db:
        for model in MODEL_ORDER:
            counts[model.__tablename__] = src_db.scalar(select(func.count()).select_from(model)) or 0

    if dry_run:
        return counts

    Base.metadata.create_all(bind=dst_engine)

    with Session(dst_engine) as dst_db:
        non_empty = [
            m.__tablename__
            for m in MODEL_ORDER
            if (dst_db.scalar(select(func.count()).select_from(m)) or 0) > 0
        ]
        if non_empty:
            raise RuntimeError(
                f"Target PostgreSQL database already has data in tables: {', '.join(non_empty)}. "
                "Aborting to prevent accidental overwrite."
            )

    with Session(src_engine) as src_db, Session(dst_engine) as dst_db:
        for model in MODEL_ORDER:
            rows = src_db.scalars(select(model)).all()
            if rows:
                dst_db.execute(model.__table__.insert(), [_row_to_dict(model, r) for r in rows])
        dst_db.commit()

    with dst_engine.begin() as conn:
        for model in MODEL_ORDER:
            table_name = model.__tablename__
            conn.execute(
                text(
                    "SELECT setval(pg_get_serial_sequence(:tbl, 'id'), "
                    "COALESCE((SELECT MAX(id) FROM " + table_name + "), 1), "
                    "EXISTS(SELECT 1 FROM " + table_name + "))"
                ),
                {"tbl": table_name},
            )

    return counts


def main():
    parser = argparse.ArgumentParser(description="Safely copy GRAND LINE data from SQLite to PostgreSQL.")
    parser.add_argument("--source-sqlite", default="sqlite:///./grand_line.db")
    parser.add_argument("--target-postgres", required=True)
    parser.add_argument("--dry-run", action="store_true", help="Inspect row counts without writing to PostgreSQL.")
    args = parser.parse_args()

    counts = migrate(args.source_sqlite, args.target_postgres, dry_run=args.dry_run)
    mode = "DRY-RUN" if args.dry_run else "MIGRATED"
    print(f"[{mode}] Row counts by table:")
    for table, count in counts.items():
        print(f"  {table}: {count}")


if __name__ == "__main__":
    main()
