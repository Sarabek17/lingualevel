"""Game bo'limlari (enum + payload) va notifications jadvali

Revision ID: e5a1c7d9f3b4
Revises: c3d8e1f5a9b2
Create Date: 2026-07-30 09:00:00.000000
"""

from __future__ import annotations

from collections.abc import Sequence

import sqlalchemy as sa
from alembic import op
from sqlalchemy.dialects import postgresql

revision: str = "e5a1c7d9f3b4"
down_revision: str | None = "c3d8e1f5a9b2"
branch_labels: str | Sequence[str] | None = None
depends_on: str | Sequence[str] | None = None


def upgrade() -> None:
    # SectionType'da a'zo nomi == qiymat (kichik harf) — yorliq to'g'ridan-to'g'ri 'game'.
    # ADD VALUE tranzaksiyadan tashqarida (autocommit) — barcha PG versiyalarida xavfsiz.
    with op.get_context().autocommit_block():
        op.execute("ALTER TYPE section_type ADD VALUE IF NOT EXISTS 'game'")

    # Game bo'lim manbasi: {game_type, data, config}
    op.add_column(
        "lesson_sections",
        sa.Column("payload", postgresql.JSONB(astext_type=sa.Text()), nullable=True),
    )

    op.create_table(
        "notifications",
        sa.Column("id", sa.Uuid(), nullable=False),
        sa.Column("user_id", sa.Uuid(), nullable=False),
        sa.Column(
            "type",
            postgresql.ENUM(
                "reminder",
                "streak",
                "badge",
                "unlock",
                "review",
                "course",
                "system",
                name="notification_type",
            ),
            nullable=False,
        ),
        sa.Column("title", sa.String(length=200), nullable=False),
        sa.Column("body", sa.Text(), nullable=False),
        sa.Column("icon", sa.String(length=16), nullable=False),
        sa.Column("link", sa.String(length=300), nullable=True),
        sa.Column("is_read", sa.Boolean(), nullable=False),
        sa.Column(
            "created_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.Column(
            "updated_at",
            sa.DateTime(timezone=True),
            server_default=sa.text("now()"),
            nullable=False,
        ),
        sa.ForeignKeyConstraint(["user_id"], ["users.id"], ondelete="CASCADE"),
        sa.PrimaryKeyConstraint("id"),
    )
    op.create_index(
        op.f("ix_notifications_user_id"), "notifications", ["user_id"], unique=False
    )
    op.create_index(
        op.f("ix_notifications_is_read"), "notifications", ["is_read"], unique=False
    )


def downgrade() -> None:
    op.drop_index(op.f("ix_notifications_is_read"), table_name="notifications")
    op.drop_index(op.f("ix_notifications_user_id"), table_name="notifications")
    op.drop_table("notifications")
    sa.Enum(name="notification_type").drop(op.get_bind(), checkfirst=True)
    op.drop_column("lesson_sections", "payload")
    # PG enum qiymatini ('game') sodda o'chirishni qo'llab-quvvatlamaydi — qoldiriladi.
