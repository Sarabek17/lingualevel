"""Testing repository — savol/test/urinish SQL/ORM."""

from __future__ import annotations

import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.testing.models import (
    Attempt,
    Question,
    Test,
    TestQuestion,
)


class TestingRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    # ── Question ──
    async def get_question(self, question_id: uuid.UUID) -> Question | None:
        return await self.db.scalar(
            select(Question).where(Question.id == question_id, Question.deleted_at.is_(None))
        )

    async def get_questions(self, ids: list[uuid.UUID]) -> list[Question]:
        rows = await self.db.scalars(select(Question).where(Question.id.in_(ids)))
        return list(rows)

    # ── Test ──
    async def get_test(self, test_id: uuid.UUID) -> Test | None:
        return await self.db.scalar(
            select(Test).where(Test.id == test_id, Test.deleted_at.is_(None))
        )

    async def get_test_with_questions(self, test_id: uuid.UUID) -> Test | None:
        return await self.db.scalar(
            select(Test)
            .where(Test.id == test_id, Test.deleted_at.is_(None))
            .options(selectinload(Test.questions).selectinload(TestQuestion.question))
        )

    async def get_test_by_lesson(self, lesson_id: uuid.UUID) -> Test | None:
        return await self.db.scalar(
            select(Test).where(Test.lesson_id == lesson_id, Test.deleted_at.is_(None))
        )

    async def max_order_in_test(self, test_id: uuid.UUID) -> int:
        current = await self.db.scalar(
            select(func.max(TestQuestion.order_index)).where(TestQuestion.test_id == test_id)
        )
        return current or 0

    # ── Attempt ──
    async def get_attempt(self, attempt_id: uuid.UUID) -> Attempt | None:
        return await self.db.scalar(select(Attempt).where(Attempt.id == attempt_id))

    async def get_attempt_with_answers(self, attempt_id: uuid.UUID) -> Attempt | None:
        return await self.db.scalar(
            select(Attempt)
            .where(Attempt.id == attempt_id)
            .options(selectinload(Attempt.answers))
        )

    async def count_attempts(self, user_id: uuid.UUID, test_id: uuid.UUID) -> int:
        return (
            await self.db.scalar(
                select(func.count(Attempt.id)).where(
                    Attempt.user_id == user_id, Attempt.test_id == test_id
                )
            )
        ) or 0

    def add(self, obj: object) -> None:
        self.db.add(obj)

    async def flush(self) -> None:
        await self.db.flush()
