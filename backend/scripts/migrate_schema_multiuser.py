"""Explicit, non-destructive schema migration script for existing GRAND LINE databases.

Upgrades legacy single-user SQLite or PostgreSQL databases to the multi-user
schema without deleting or overwriting existing records:
  - Adds users.email, users.password_hash, users.avatar, users.created_at
  - Adds user_id column to inventory, chat_conversations, chat_messages,
    attachments, examination_attempts, adventure_events, and battle_history
  - Replaces legacy global UNIQUE(power_id) constraint on inventory with
    UNIQUE(user_id, power_id) so multiple users can own the same power
  - Backfills NULL user_id rows to the earliest existing user (if present)

Usage:
    python scripts/migrate_schema_multiuser.py --database-url sqlite:///./grand_line.db --dry-run
    python scripts/migrate_schema_multiuser.py --database-url sqlite:///./grand_line.db
"""

import argparse
from pathlib import Path
import sys

from sqlalchemy import create_engine, inspect, text

BACKEND_ROOT = Path(__file__).resolve().parents[1]
if str(BACKEND_ROOT) not in sys.path:
    sys.path.insert(0, str(BACKEND_ROOT))

from app.core.database import normalize_database_url  # noqa: E402

USER_SCOPED_TABLES = [
    "inventory",
    "chat_conversations",
    "chat_messages",
    "attachments",
    "examination_attempts",
    "adventure_events",
    "battle_history",
    "battle_duels",
]


def _get_columns(conn, table_name: str) -> set[str]:
    insp = inspect(conn)
    if not insp.has_table(table_name):
        return set()
    return {col["name"] for col in insp.get_columns(table_name)}


def migrate_schema(database_url: str, dry_run: bool = True) -> list[str]:
    norm_url = normalize_database_url(database_url)
    is_sqlite = norm_url.startswith("sqlite")
    engine = create_engine(
        norm_url,
        connect_args={"check_same_thread": False} if is_sqlite else {},
    )
    planned: list[str] = []

    with engine.begin() as conn:
        user_cols = _get_columns(conn, "users")
        if user_cols:
            if "email" not in user_cols:
                planned.append("ALTER TABLE users ADD COLUMN email VARCHAR")
            if "password_hash" not in user_cols:
                planned.append("ALTER TABLE users ADD COLUMN password_hash VARCHAR")
            if "avatar" not in user_cols:
                planned.append("ALTER TABLE users ADD COLUMN avatar VARCHAR DEFAULT 'navigator'")
            if "created_at" not in user_cols:
                planned.append("ALTER TABLE users ADD COLUMN created_at TIMESTAMP")

        for tbl in USER_SCOPED_TABLES:
            cols = _get_columns(conn, tbl)
            if cols and "user_id" not in cols:
                planned.append(f"ALTER TABLE {tbl} ADD COLUMN user_id INTEGER")

        if dry_run:
            return planned

        for stmt in planned:
            conn.execute(text(stmt))

        if user_cols and "email" not in user_cols:
            conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_email ON users (email)"))

        if user_cols and not is_sqlite:
            conn.execute(text("ALTER TABLE users ALTER COLUMN email DROP NOT NULL"))

        if user_cols:
            dups = conn.execute(
                text("SELECT lower(username), COUNT(*) FROM users GROUP BY lower(username) HAVING COUNT(*) > 1")
            ).fetchall()
            if not dups:
                conn.execute(text("CREATE UNIQUE INDEX IF NOT EXISTS ix_users_username_lower ON users (lower(username))"))
                planned.append("Ensured unique case-insensitive index ix_users_username_lower on users(username)")

        # Rebuild or update inventory uniqueness so multiple users can own the same power_id
        inv_cols = _get_columns(conn, "inventory")
        if inv_cols:
            if is_sqlite:
                indexes = conn.execute(text("PRAGMA index_list(inventory)")).fetchall()
                has_global_unique_power = False
                for idx in indexes:
                    idx_name = idx[1]
                    is_unique = bool(idx[2])
                    if is_unique:
                        idx_cols = [r[2] for r in conn.execute(text(f"PRAGMA index_info('{idx_name}')")).fetchall()]
                        if idx_cols == ["power_id"]:
                            has_global_unique_power = True
                if has_global_unique_power:
                    conn.execute(
                        text(
                            """
                            CREATE TABLE inventory_new (
                                id INTEGER PRIMARY KEY,
                                user_id INTEGER REFERENCES users(id) ON DELETE CASCADE,
                                power_id VARCHAR NOT NULL,
                                status VARCHAR NOT NULL DEFAULT 'locked',
                                equipped BOOLEAN NOT NULL DEFAULT 0,
                                CONSTRAINT uq_inventory_user_power UNIQUE (user_id, power_id)
                            )
                            """
                        )
                    )
                    conn.execute(
                        text(
                            """
                            INSERT INTO inventory_new (id, user_id, power_id, status, equipped)
                            SELECT id, user_id, power_id, status, equipped FROM inventory
                            """
                        )
                    )
                    conn.execute(text("DROP TABLE inventory"))
                    conn.execute(text("ALTER TABLE inventory_new RENAME TO inventory"))
                    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_inventory_user_id ON inventory (user_id)"))
                    conn.execute(text("CREATE INDEX IF NOT EXISTS ix_inventory_power_id ON inventory (power_id)"))
                    planned.append("Rebuilt SQLite inventory table with UNIQUE(user_id, power_id)")
            else:
                conn.execute(text("ALTER TABLE inventory DROP CONSTRAINT IF EXISTS inventory_power_id_key"))
                conn.execute(
                    text(
                        """
                        DO $$
                        BEGIN
                            IF NOT EXISTS (
                                SELECT 1 FROM pg_constraint WHERE conname = 'uq_inventory_user_power'
                            ) THEN
                                ALTER TABLE inventory
                                ADD CONSTRAINT uq_inventory_user_power UNIQUE (user_id, power_id);
                            END IF;
                        END$$;
                        """
                    )
                )
                planned.append("Updated PostgreSQL inventory constraint to UNIQUE(user_id, power_id)")

        # Assign legacy rows (user_id IS NULL) to the earliest existing user if any
        if user_cols:
            legacy_user_id = conn.execute(text("SELECT id FROM users ORDER BY id ASC LIMIT 1")).scalar()
            if legacy_user_id is not None:
                for tbl in USER_SCOPED_TABLES:
                    if _get_columns(conn, tbl):
                        conn.execute(
                            text(f"UPDATE {tbl} SET user_id = :uid WHERE user_id IS NULL"),
                            {"uid": legacy_user_id},
                        )
                planned.append(f"Backfilled legacy NULL user_id rows to user id={legacy_user_id}")

    return planned


def main():
    parser = argparse.ArgumentParser(description="Safely upgrade GRAND LINE database schema for multi-user isolation.")
    parser.add_argument("--database-url", default="sqlite:///./grand_line.db")
    parser.add_argument("--dry-run", action="store_true", help="Inspect planned schema changes without modifying DB.")
    args = parser.parse_args()

    actions = migrate_schema(args.database_url, dry_run=args.dry_run)
    prefix = "DRY-RUN" if args.dry_run else "APPLIED"
    if not actions:
        print(f"[{prefix}] Schema already up to date.")
    else:
        print(f"[{prefix}] Schema steps:")
        for item in actions:
            print(f"  - {item}")


if __name__ == "__main__":
    main()
