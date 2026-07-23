"""Async SQLAlchemy 2.0 — engine, session, Base va umumiy mixinlar.

Barcha modullar shu Base va mixinlardan foydalanadi. Celery tasklar
`session_scope()` ni `asyncio.run(...)` ichida ishlatadi (worker.py ga qarang).
"""

from __future__ import annotations

import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import datetime

from sqlalchemy import DateTime, func
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column

from app.core.config import settings

_engine_kwargs: dict = {"pool_pre_ping": True}
if not settings.database_url.startswith("sqlite"):
    # Pool sozlamalari SQLite'da qo'llanmaydi (faqat Postgres uchun)
    _engine_kwargs.update(pool_size=10, max_overflow=20)

engine = create_async_engine(
    settings.database_url,
    echo=False,  # SQL logini kerak bo'lganda True qiling
    **_engine_kwargs,
)

async_session_maker = async_sessionmaker(
    engine,
    class_=AsyncSession,
    expire_on_commit=False,
    autoflush=False,
)


class Base(DeclarativeBase):
    """Barcha ORM modellari uchun asos."""


class UUIDMixin:
    """Enumeratsiya qilib bo'lmaydigan UUID birlamchi kalit (xavfsizlik uchun)."""

    id: Mapped[uuid.UUID] = mapped_column(primary_key=True, default=uuid.uuid4)


class TimestampMixin:
    created_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True), server_default=func.now(), nullable=False
    )
    updated_at: Mapped[datetime] = mapped_column(
        DateTime(timezone=True),
        server_default=func.now(),
        onupdate=func.now(),
        nullable=False,
    )


class SoftDeleteMixin:
    """O'quv tarixini yo'qotmaslik uchun — qattiq o'chirish o'rniga belgilash."""

    deleted_at: Mapped[datetime | None] = mapped_column(
        DateTime(timezone=True), nullable=True, default=None
    )

    @property
    def is_deleted(self) -> bool:
        return self.deleted_at is not None


async def get_db() -> AsyncIterator[AsyncSession]:
    """FastAPI dependency: har so'rov uchun bitta sessiya (tranzaksiya chegarasi)."""
    async with async_session_maker() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise


@asynccontextmanager
async def session_scope() -> AsyncIterator[AsyncSession]:
    """Celery tasklar / skriptlar uchun: kontekst-menejer sessiya."""
    async with async_session_maker() as session:
        try:
            yield session
            await session.commit()
        except Exception:
            await session.rollback()
            raise
