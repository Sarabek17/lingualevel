"""Path repository — progress, badge SQL/ORM."""

from __future__ import annotations

import uuid

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.path.models import (
    Badge,
    LessonState,
    UserBadge,
    UserLessonProgress,
)


class PathRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def get_progress(
        self, user_id: uuid.UUID, lesson_id: uuid.UUID
    ) -> UserLessonProgress | None:
        return await self.db.scalar(
            select(UserLessonProgress).where(
                UserLessonProgress.user_id == user_id,
                UserLessonProgress.lesson_id == lesson_id,
            )
        )

    async def list_progress(self, user_id: uuid.UUID) -> dict[uuid.UUID, UserLessonProgress]:
        rows = await self.db.scalars(
            select(UserLessonProgress).where(UserLessonProgress.user_id == user_id)
        )
        return {p.lesson_id: p for p in rows}

    async def completed_lesson_ids(self, user_id: uuid.UUID) -> set[uuid.UUID]:
        rows = await self.db.scalars(
            select(UserLessonProgress.lesson_id).where(
                UserLessonProgress.user_id == user_id,
                UserLessonProgress.status == LessonState.completed,
            )
        )
        return set(rows)

    def upsert_progress(self, progress: UserLessonProgress) -> None:
        self.db.add(progress)

    # ── Badges ──
    async def get_badge_by_code(self, code: str) -> Badge | None:
        return await self.db.scalar(select(Badge).where(Badge.code == code))

    async def user_has_badge(self, user_id: uuid.UUID, badge_id: uuid.UUID) -> bool:
        found = await self.db.scalar(
            select(UserBadge.id).where(
                UserBadge.user_id == user_id, UserBadge.badge_id == badge_id
            )
        )
        return found is not None

    def award_badge(self, user_id: uuid.UUID, badge_id: uuid.UUID) -> None:
        self.db.add(UserBadge(user_id=user_id, badge_id=badge_id))

    async def list_user_badges(self, user_id: uuid.UUID) -> list[Badge]:
        rows = await self.db.scalars(
            select(Badge)
            .join(UserBadge, UserBadge.badge_id == Badge.id)
            .where(UserBadge.user_id == user_id)
            .order_by(UserBadge.created_at)
        )
        return list(rows)

    # ── Leaderboard ──
    async def leaderboard(self, limit: int) -> list[tuple[uuid.UUID, str, int, int]]:
        from app.modules.users.models import User, UserRole

        rows = await self.db.execute(
            select(User.id, User.full_name, User.xp_total, User.streak_days)
            .where(
                User.role == UserRole.student,
                User.is_active.is_(True),
                User.deleted_at.is_(None),
            )
            .order_by(User.xp_total.desc())
            .limit(limit)
        )
        return [tuple(r) for r in rows.all()]

    async def flush(self) -> None:
        await self.db.flush()
