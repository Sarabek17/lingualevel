"""cefr_level enum'ga C2 qo'shish

Revision ID: b7c2f9a4e1d8
Revises: 94f4d5bd0a4e
Create Date: 2026-07-28 04:10:00.000000
"""

from __future__ import annotations

from collections.abc import Sequence

from alembic import op

revision: str = "b7c2f9a4e1d8"
down_revision: str | None = "94f4d5bd0a4e"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # DIQQAT: enum yorliqlari SQLAlchemy a'zo NOMLARI (kichik harf: a1..c1),
    # qiymatlar (A1..C1) EMAS — chunki model values_callable ishlatmaydi.
    # Shu bois C2 uchun yorliq 'c2' bo'lishi shart.
    # ALTER TYPE ... ADD VALUE tranzaksiyadan tashqarida ishlashi kerak (barcha PG
    # versiyalarida xavfsiz). IF NOT EXISTS — create_all bilan yaratilgan bazada
    # qiymat allaqachon bo'lsa xato bermaydi (idempotent).
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE cefr_level ADD VALUE IF NOT EXISTS 'c2'")


def downgrade() -> None:
    # PostgreSQL enum qiymatini o'chirishni sodda qo'llab-quvvatlamaydi —
    # downgrade uchun no-op (qiymat qoladi, zarar yo'q).
    pass
