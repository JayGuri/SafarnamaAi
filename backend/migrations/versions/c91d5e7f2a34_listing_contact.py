"""private contact details on group trips

Revision ID: c91d5e7f2a34
Revises: b7e3c1a94d20
Create Date: 2026-12-22 16:00:00.000000
"""
import sqlalchemy as sa
from alembic import op

revision = "c91d5e7f2a34"
down_revision = "b7e3c1a94d20"
branch_labels = None
depends_on = None


def upgrade() -> None:
    with op.batch_alter_table("listings") as b:
        b.add_column(sa.Column("contact", sa.String(200), nullable=False, server_default=""))


def downgrade() -> None:
    with op.batch_alter_table("listings") as b:
        b.drop_column("contact")
