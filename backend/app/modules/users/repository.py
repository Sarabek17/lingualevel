"""Users repository — faqat SQL/ORM. Biznes-qoidalar YO'Q."""

from __future__ import annotations

import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.users.models import User, UserRole


class UserRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get(self, user_id: uuid.UUID) -> User | None:
        return await self.db.scalar(
            select(User).where(User.id == user_id, User.deleted_at.is_(None))
        )

    async def get_by_username(self, username: str) -> User | None:
        return await self.db.scalar(
            select(User).where(
                func.lower(User.username) == username.lower(),
                User.deleted_at.is_(None),
            )
        )

    async def list_paginated(
        self, offset: int, limit: int, role: UserRole | None = None
    ) -> tuple[list[User], int]:
        base = select(User).where(User.deleted_at.is_(None))
        if role is not None:
            base = base.where(User.role == role)

        total = await self.db.scalar(select(func.count()).select_from(base.subquery())) or 0
        rows = await self.db.scalars(
            base.order_by(User.created_at.desc()).offset(offset).limit(limit)
        )
        return list(rows), total

    def add(self, user: User) -> None:
        self.db.add(user)

    async def flush(self) -> None:
        await self.db.flush()
