"""Integratsiya testlari konfiguratsiyasi.

Postgres kerak (JSONB uchun). DATABASE_URL env orqali beriladi. AI o'rniga fake.
Ishga tushirish:
  DATABASE_URL="postgresql+asyncpg://et:et@localhost:5456/et_test" \
  USE_FAKE_AI=1 pytest tests/integration -q
"""

from __future__ import annotations

import asyncio
import os
import sys
import tempfile

import pytest_asyncio

# Windows'da asyncpg Proactor loop bilan ulanishni yopishda xato beradi —
# SelectorEventLoop bu muammoni hal qiladi (app import'idan OLDIN o'rnatiladi).
if sys.platform == "win32":
    asyncio.set_event_loop_policy(asyncio.WindowsSelectorEventLoopPolicy())

os.environ.setdefault("USE_FAKE_AI", "1")
# Test media'ni yozib bo'ladigan vaqtinchalik papkaga yo'naltiramiz
os.environ.setdefault("MEDIA_ROOT", tempfile.mkdtemp(prefix="et_test_media_"))

from httpx import ASGITransport, AsyncClient  # noqa: E402

from app.core.db import Base, engine  # noqa: E402
from app.main import app  # noqa: E402
from app.models_registry import metadata  # noqa: E402,F401


@pytest_asyncio.fixture(scope="session", loop_scope="session", autouse=True)
async def _schema():
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.drop_all)
        await conn.run_sync(Base.metadata.create_all)
    yield
    await engine.dispose()


@pytest_asyncio.fixture(scope="session", loop_scope="session", autouse=True)
async def _seed_users(_schema):
    """Barcha testlar uchun bitta admin va bitta kursant."""
    from app.core.db import session_scope
    from app.core.security import hash_password
    from app.modules.users.models import User, UserRole

    async with session_scope() as db:
        db.add(
            User(
                username="admin1",
                full_name="Admin",
                password_hash=hash_password("pass1234"),
                role=UserRole.admin,
            )
        )
        db.add(
            User(
                username="stud1",
                full_name="Student",
                password_hash=hash_password("pass1234"),
                role=UserRole.student,
            )
        )
    yield


async def auth_header(client, username: str, password: str = "pass1234") -> dict[str, str]:
    r = await client.post("/api/v1/auth/login", json={"username": username, "password": password})
    assert r.status_code == 200, r.text
    return {"Authorization": f"Bearer {r.json()['access_token']}"}


@pytest_asyncio.fixture(loop_scope="session")
async def client():
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="https://test") as ac:
        yield ac
