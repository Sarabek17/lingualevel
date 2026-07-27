"""Users service — biznes-qoidalar, tranzaksiya chegarasi shu yerda."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.exceptions import AuthError, ConflictError, NotFoundError, RateLimitError
from app.core.security import (
    create_access_token,
    create_refresh_token,
    decode_token,
    hash_password_async,
    needs_rehash,
    verify_password_async,
)
from app.modules.users.models import User, UserRole
from app.modules.users.rate_limit import LoginRateLimiter
from app.modules.users.repository import UserRepository
from app.modules.users.schemas import TokenPair, UserCreate, UserUpdate


class UserService:
    def __init__(self, db: AsyncSession, limiter: LoginRateLimiter | None = None) -> None:
        self.db = db
        self.repo = UserRepository(db)
        self.limiter = limiter

    # ── Auth ──
    async def authenticate(self, username: str, password: str) -> TokenPair:
        if self.limiter is not None and not await self.limiter.allow(username):
            raise RateLimitError(
                "Juda ko'p urinish. Birozdan so'ng qayta urinib ko'ring.",
                details={"retry_after_seconds": settings.login_window_seconds},
            )

        user = await self.repo.get_by_username(username)
        if user is None or not await verify_password_async(password, user.password_hash):
            if self.limiter is not None:
                await self.limiter.hit(username)
            raise AuthError("Login yoki parol noto'g'ri", details={"reason": "bad_credentials"})

        if not user.is_active:
            raise AuthError("Hisob bloklangan", details={"reason": "inactive"})

        # Parol xesh algoritmi eskirsa — jimgina yangilaymiz
        if needs_rehash(user.password_hash):
            user.password_hash = await hash_password_async(password)

        if self.limiter is not None:
            await self.limiter.reset(username)

        return self._issue_tokens(user)

    async def refresh(self, refresh_token: str) -> TokenPair:
        payload = decode_token(refresh_token, expected_type="refresh")
        user = await self.repo.get(uuid.UUID(payload["sub"]))
        if user is None or not user.is_active:
            raise AuthError("Foydalanuvchi yaroqsiz", details={"reason": "inactive"})
        return self._issue_tokens(user)

    def _issue_tokens(self, user: User) -> TokenPair:
        return TokenPair(
            access_token=create_access_token(user.id, user.role.value),
            refresh_token=create_refresh_token(user.id),
        )

    # ── CRUD (admin) ──
    async def create_user(self, data: UserCreate) -> User:
        if await self.repo.get_by_username(data.username) is not None:
            raise ConflictError(
                "Bu login band", details={"field": "username", "value": data.username}
            )
        user = User(
            username=data.username,
            full_name=data.full_name,
            password_hash=await hash_password_async(data.password),
            role=data.role,
            level=data.level,
            daily_xp_goal=data.daily_xp_goal,
        )
        self.repo.add(user)
        await self.repo.flush()
        return user

    async def get_user(self, user_id: uuid.UUID) -> User:
        user = await self.repo.get(user_id)
        if user is None:
            raise NotFoundError("Foydalanuvchi topilmadi")
        return user

    async def list_users(
        self, offset: int, limit: int, role: UserRole | None = None
    ) -> tuple[list[User], int]:
        return await self.repo.list_paginated(offset, limit, role)

    async def update_user(self, user_id: uuid.UUID, data: UserUpdate) -> User:
        user = await self.get_user(user_id)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(user, field, value)
        await self.repo.flush()
        return user

    async def reset_password(self, user_id: uuid.UUID, new_password: str) -> None:
        user = await self.get_user(user_id)
        user.password_hash = await hash_password_async(new_password)
        await self.repo.flush()

    async def deactivate(self, user_id: uuid.UUID) -> None:
        user = await self.get_user(user_id)
        user.is_active = False
        user.deleted_at = datetime.now(UTC)
        await self.repo.flush()
