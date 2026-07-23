"""Umumiy Redis ulanishi (rate-limit, kesh uchun)."""

from __future__ import annotations

from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import Depends
from redis.asyncio import Redis, from_url

from app.core.config import settings

_redis: Redis | None = None


def get_redis_client() -> Redis:
    global _redis
    if _redis is None:
        _redis = from_url(settings.redis_url, encoding="utf-8", decode_responses=True)
    return _redis


async def get_redis() -> AsyncIterator[Redis]:
    yield get_redis_client()


RedisDep = Annotated[Redis, Depends(get_redis)]
