"""Tranzaksiya javobdan OLDIN yakunlanishi (yarat → darhol ishlat poygasi).

`yield` li FastAPI bog'liqligining exit kodi javob jo'natilgandan keyin ishlaydi,
shu bois commit `DbCommitMiddleware` da — javob hali chiqmagan paytda — bajariladi.
Bu test middleware chindan ham commit chaqirishini va uni javobdan oldin
qilishini tekshiradi.
"""

from __future__ import annotations

import asyncio
from collections.abc import AsyncIterator

import pytest
from fastapi import Depends, FastAPI, Request
from httpx import ASGITransport, AsyncClient

from app.core.db import DbCommitMiddleware


class FakeSession:
    """Minimal AsyncSession o'rnini bosuvchi (in_transaction/commit)."""

    def __init__(self) -> None:
        self._in_tx = True
        self.commits = 0

    def in_transaction(self) -> bool:
        return self._in_tx

    async def commit(self) -> None:
        self.commits += 1
        self._in_tx = False


def _build_app(session: FakeSession, *, fail: bool = False) -> FastAPI:
    app = FastAPI()
    app.add_middleware(DbCommitMiddleware)

    async def fake_db(request: Request) -> AsyncIterator[FakeSession]:
        request.state.db_session = session
        yield session

    @app.get("/ok")
    async def ok(_db: FakeSession = Depends(fake_db)) -> dict:  # noqa: B008
        return {"ok": True}

    @app.get("/boom")
    async def boom(_db: FakeSession = Depends(fake_db)) -> dict:  # noqa: B008
        if fail:
            raise RuntimeError("xato")
        return {}

    return app


@pytest.mark.asyncio
async def test_middleware_commits_open_transaction():
    session = FakeSession()
    app = _build_app(session)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://t") as client:
        r = await client.get("/ok")
    assert r.status_code == 200
    assert session.commits == 1


@pytest.mark.asyncio
async def test_middleware_skips_when_no_transaction():
    """Sessiya allaqachon yopilgan bo'lsa qayta commit qilinmaydi."""
    session = FakeSession()
    session._in_tx = False  # noqa: SLF001 — soxta obyekt holati
    app = _build_app(session)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://t") as client:
        await client.get("/ok")
    assert session.commits == 0


@pytest.mark.asyncio
async def test_middleware_commit_happens_before_response_body():
    """Commit javob tanasi yig'ilishidan oldin tugashi kerak (poyga yopilgani)."""
    order: list[str] = []

    class SlowSession(FakeSession):
        async def commit(self) -> None:
            await asyncio.sleep(0.05)
            order.append("commit")
            await super().commit()

    session = SlowSession()
    app = _build_app(session)
    transport = ASGITransport(app=app)
    async with AsyncClient(transport=transport, base_url="http://t") as client:
        await client.get("/ok")
        order.append("javob")

    assert order == ["commit", "javob"]
