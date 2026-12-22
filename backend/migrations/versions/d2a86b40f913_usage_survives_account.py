"""usage counts outlive the account that made them

Revision ID: d2a86b40f913
Revises: c91d5e7f2a34
Create Date: 2026-12-22 21:00:00.000000
"""
import sqlalchemy as sa
from alembic import op

revision = "d2a86b40f913"
down_revision = "c91d5e7f2a34"
branch_labels = None
depends_on = None

FK = "usage_events_user_id_fkey"  # Postgres's own name for it; the convention gives SQLite's the same
NAMING = {"fk": "%(table_name)s_%(column_0_name)s_fkey"}


def _set(nullable: bool, ondelete: str) -> None:
    with op.batch_alter_table("usage_events", naming_convention=NAMING) as b:
        b.drop_constraint(FK, type_="foreignkey")
        b.alter_column("user_id", existing_type=sa.String(32), nullable=nullable)
        b.create_foreign_key(FK, "users", ["user_id"], ["id"], ondelete=ondelete)


def upgrade() -> None:
    _set(True, "SET NULL")


def downgrade() -> None:
    op.execute("DELETE FROM usage_events WHERE user_id IS NULL")
    _set(False, "CASCADE")
