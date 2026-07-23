"""Login urinishlarini Redis hisoblagichi bilan cheklash."""

from __future__ import annotations

from redis.asyncio import Redis

from app.core.config import settings


class LoginRateLimiter:
    def __init__(self, redis: Redis) -> None:
        self.redis = redis

    def _key(self, username: str) -> str:
        return f"login_attempts:{username.lower()}"

    async def allow(self, username: str) -> bool:
        count = await self.redis.get(self._key(username))
        return count is None or int(count) < settings.login_max_attempts

    async def hit(self, username: str) -> None:
        key = self._key(username)
        async with self.redis.pipeline(transaction=True) as pipe:
            pipe.incr(key)
            pipe.expire(key, settings.login_window_seconds)
            await pipe.execute()

    async def reset(self, username: str) -> None:
        await self.redis.delete(self._key(username))
