"""Daraja imtihoni: tests.level ustuni

Revision ID: f7b2c4d6e8a1
Revises: e5a1c7d9f3b4
Create Date: 2026-08-12 09:00:00.000000
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "f7b2c4d6e8a1"
down_revision: str | None = "e5a1c7d9f3b4"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # `cefr_level` enum tipi bazada allaqachon bor (users.level, courses.level) —
    # create_type=False bilan qayta yaratishga urinmaymiz.
    cefr = postgresql.ENUM(name="cefr_level", create_type=False)
    op.add_column("tests", sa.Column("level", cefr, nullable=True))
    op.create_index(op.f("ix_tests_level"), "tests", ["level"], unique=False)


def downgrade() -> None:
    op.drop_index(op.f("ix_tests_level"), table_name="tests")
    op.drop_column("tests", "level")
