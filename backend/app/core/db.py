"""Async SQLAlchemy 2.0 — engine, session, Base va umumiy mixinlar.

Barcha modullar shu Base va mixinlardan foydalanadi. Celery tasklar
`session_scope()` ni `asyncio.run(...)` ichida ishlatadi (worker.py ga qarang).
"""

from __future__ import annotations

import os
import uuid
from collections.abc import AsyncIterator
from contextlib import asynccontextmanager
from datetime import datetime

from fastapi import Request
from sqlalchemy import DateTime, func
from sqlalchemy.ext.asyncio import (
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import DeclarativeBase, Mapped, mapped_column
from sqlalchemy.pool import NullPool
from starlette.middleware.base import BaseHTTPMiddleware

from app.core.config import settings

# Engine pool tanlovi:
#  - SQLite (test): standart pool
#  - Celery worker (CELERY_WORKER=1): NullPool — har task asyncio.run bilan alohida
#    event loop yaratadi; poolli ulanish eski loop'ga bog'lanib "different loop" xatosi
#    beradi. NullPool ulanishni saqlamaydi → loop-xavfsiz.
#  - API (uvicorn, bitta loop): to'liq pool (ishlash uchun).
if settings.database_url.startswith("sqlite"):
    _engine_kwargs: dict = {}
elif os.getenv("CELERY_WORKER") == "1":
    _engine_kwargs = {"poolclass": NullPool}
else:
    _engine_kwargs = {"pool_pre_ping": True, "pool_size": 10, "max_overflow": 20}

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


async def get_db(request: Request) -> AsyncIterator[AsyncSession]:
    """FastAPI dependency: har so'rov uchun bitta sessiya (tranzaksiya chegarasi).

    Sessiya `request.state` ga yoziladi — `DbCommitMiddleware` uni javob mijozga
    ketishidan OLDIN commit qiladi (sababi pastda). Bu yerdagi commit zaxira:
    middleware ishlamagan holatlar uchun.
    """
    async with async_session_maker() as session:
        request.state.db_session = session
        try:
            yield session
            if session.in_transaction():
                await session.commit()
        except Exception:
            await session.rollback()
            raise


class DbCommitMiddleware(BaseHTTPMiddleware):
    """Tranzaksiyani javob yuborilishidan OLDIN yakunlaydi.

    `yield` li FastAPI bog'liqliklarining "exit" kodi javob mijozga jo'natilgandan
    KEYIN ishlaydi. Ya'ni `get_db` dagi commit kechikadi va mijoz 201 javobini olib
    darhol yangi so'rov yuborsa (masalan modul yaratib darhol e'lon qilsa), o'sha
    so'rov boshqa uvicorn worker'ida hali ko'rinmagan yozuvni izlab 404 oladi.
    Yuk ostida bu haqiqatan uchraydi (e2e testlarda "Modul topilmadi" bilan tutildi).

    Middleware `call_next` qaytgach commit qiladi — bu paytda javob hali Starlette
    navbatida, mijozga chiqmagan. Shu bilan "yarat → darhol ishlat" poygasi yopiladi.
    """

    async def dispatch(self, request: Request, call_next):  # noqa: ANN001, ANN201
        response = await call_next(request)
        session: AsyncSession | None = getattr(request.state, "db_session", None)
        if session is not None and session.in_transaction():
            await session.commit()
        return response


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
