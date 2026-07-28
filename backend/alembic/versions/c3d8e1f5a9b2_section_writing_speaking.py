"""section_type enum'ga writing va speaking qo'shish

Revision ID: c3d8e1f5a9b2
Revises: b7c2f9a4e1d8
Create Date: 2026-07-28 05:30:00.000000
"""

from __future__ import annotations

from collections.abc import Sequence

from alembic import op

revision: str = "c3d8e1f5a9b2"
down_revision: str | None = "b7c2f9a4e1d8"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # SectionType enumda a'zo nomi == qiymat (kichik harf: text/audio/...), shu bois
    # yorliqlar to'g'ridan-to'g'ri 'writing'/'speaking'. ADD VALUE tranzaksiyadan
    # tashqarida ishlaydi (barcha PG versiyalarida xavfsiz); IF NOT EXISTS — idempotent.
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE section_type ADD VALUE IF NOT EXISTS 'writing'")
        op.execute("ALTER TYPE section_type ADD VALUE IF NOT EXISTS 'speaking'")


def downgrade() -> None:
    # PostgreSQL enum qiymatini sodda o'chirishni qo'llab-quvvatlamaydi — no-op.
    pass
