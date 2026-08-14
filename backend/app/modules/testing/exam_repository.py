"""Daraja imtihoni repository — final testlar, savol banki, urinishlar bo'yicha so'rovlar.

Faqat SQL/ORM. Biznes qoidalari `levels.py` (sof) va `exam_service.py` da.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass
from datetime import datetime

from sqlalchemy import Select, func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.testing.models import (
    Answer,
    Attempt,
    AttemptStatus,
    Question,
    Test,
    TestKind,
    TestQuestion,
)
from app.modules.users.models import CEFRLevel, User


@dataclass(frozen=True)
class AttemptRow:
    """Bitta imtihon urinishi — o'qituvchi ro'yxati uchun tayyor qator."""

    attempt_id: uuid.UUID
    user_id: uuid.UUID
    full_name: str
    username: str
    score_percent: int
    passed: bool
    status: str
    created_at: datetime
    question_count: int
    correct_count: int


class ExamRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    # ── Final testlar ──
    def _final_tests_stmt(self) -> Select:
        return select(Test).where(
            Test.kind == TestKind.final,
            Test.level.is_not(None),
            Test.deleted_at.is_(None),
        )

    async def get_exam(self, level: CEFRLevel) -> Test | None:
        return await self.db.scalar(self._final_tests_stmt().where(Test.level == level))

    async def list_exams(self) -> dict[CEFRLevel, Test]:
        rows = await self.db.scalars(self._final_tests_stmt())
        # Bir darajaga bitta imtihon (service kafolatlaydi); dublikat bo'lsa eng eskisi.
        exams: dict[CEFRLevel, Test] = {}
        for test in sorted(rows, key=lambda t: t.created_at):
            exams.setdefault(test.level, test)
        return exams

    # ── Savol banki ──
    async def bank_sizes(self, test_ids: list[uuid.UUID]) -> dict[uuid.UUID, int]:
        """Har test uchun bankdagi (o'chirilmagan) savollar soni."""
        if not test_ids:
            return {}
        rows = await self.db.execute(
            select(TestQuestion.test_id, func.count(TestQuestion.id))
            .join(Question, Question.id == TestQuestion.question_id)
            .where(TestQuestion.test_id.in_(test_ids), Question.deleted_at.is_(None))
            .group_by(TestQuestion.test_id)
        )
        return dict(rows.all())  # type: ignore[arg-type]

    async def bank_size(self, test_id: uuid.UUID) -> int:
        return (await self.bank_sizes([test_id])).get(test_id, 0)

    async def list_bank_questions(
        self, test_id: uuid.UUID, offset: int, limit: int
    ) -> list[Question]:
        rows = await self.db.scalars(
            select(Question)
            .join(TestQuestion, TestQuestion.question_id == Question.id)
            .where(TestQuestion.test_id == test_id, Question.deleted_at.is_(None))
            .order_by(TestQuestion.order_index)
            .offset(offset)
            .limit(limit)
        )
        return list(rows)

    async def bank_type_counts(self, test_id: uuid.UUID) -> dict[str, int]:
        rows = await self.db.execute(
            select(Question.type, func.count(Question.id))
            .join(TestQuestion, TestQuestion.question_id == Question.id)
            .where(TestQuestion.test_id == test_id, Question.deleted_at.is_(None))
            .group_by(Question.type)
        )
        return {qtype.value: count for qtype, count in rows.all()}

    async def bank_audio_count(self, test_id: uuid.UUID) -> int:
        return (
            await self.db.scalar(
                select(func.count(Question.id))
                .join(TestQuestion, TestQuestion.question_id == Question.id)
                .where(
                    TestQuestion.test_id == test_id,
                    Question.deleted_at.is_(None),
                    Question.media_id.is_not(None),
                )
            )
        ) or 0

    async def get_test_question_link(
        self, test_id: uuid.UUID, question_id: uuid.UUID
    ) -> TestQuestion | None:
        return await self.db.scalar(
            select(TestQuestion).where(
                TestQuestion.test_id == test_id, TestQuestion.question_id == question_id
            )
        )

    # ── Kursant statistikasi ──
    async def user_exam_stats(
        self, user_id: uuid.UUID
    ) -> dict[CEFRLevel, tuple[int, int, bool]]:
        """Daraja → (urinishlar soni, eng yaxshi ball, o'tganmi)."""
        rows = await self.db.execute(
            select(
                Test.level,
                func.count(Attempt.id),
                func.coalesce(func.max(Attempt.score_percent), 0),
                func.bool_or(Attempt.passed),
            )
            .join(Attempt, Attempt.test_id == Test.id)
            .where(
                Attempt.user_id == user_id,
                Test.kind == TestKind.final,
                Test.level.is_not(None),
                Test.deleted_at.is_(None),
            )
            .group_by(Test.level)
        )
        return {
            level: (int(count), int(best), bool(passed))
            for level, count, best, passed in rows.all()
        }

    async def passed_levels(self, user_id: uuid.UUID) -> set[CEFRLevel]:
        rows = await self.db.scalars(
            select(Test.level)
            .join(Attempt, Attempt.test_id == Test.id)
            .where(
                Attempt.user_id == user_id,
                Attempt.passed.is_(True),
                Test.kind == TestKind.final,
                Test.level.is_not(None),
                Test.deleted_at.is_(None),
            )
            .distinct()
        )
        return set(rows)

    # ── O'qituvchi: natijalar ──
    async def attempt_rows(self, test_id: uuid.UUID) -> list[AttemptRow]:
        """Imtihonning barcha topshirilgan urinishlari — to'g'ri javoblar soni bilan.

        Bitta so'rov: sahifalash va kursant kesimidagi jamlash servisda (oflayn
        o'rnatmada bir imtihonda ~50 kursant × bir necha urinish — ro'yxat kichik).
        """
        rows = await self.db.execute(
            select(
                Attempt.id,
                Attempt.user_id,
                User.full_name,
                User.username,
                Attempt.score_percent,
                Attempt.passed,
                Attempt.status,
                Attempt.created_at,
                func.count(Answer.id),
                func.count(Answer.id).filter(Answer.is_correct.is_(True)),
            )
            .join(User, User.id == Attempt.user_id)
            .outerjoin(Answer, Answer.attempt_id == Attempt.id)
            .where(Attempt.test_id == test_id, Attempt.status != AttemptStatus.in_progress)
            .group_by(
                Attempt.id,
                Attempt.user_id,
                User.full_name,
                User.username,
                Attempt.score_percent,
                Attempt.passed,
                Attempt.status,
                Attempt.created_at,
            )
            .order_by(Attempt.created_at.desc())
        )
        return [
            AttemptRow(
                attempt_id=r[0],
                user_id=r[1],
                full_name=r[2],
                username=r[3],
                score_percent=int(r[4]),
                passed=bool(r[5]),
                status=r[6].value,
                created_at=r[7],
                question_count=int(r[8]),
                correct_count=int(r[9]),
            )
            for r in rows.all()
        ]

    async def get_attempt_full(
        self, attempt_id: uuid.UUID
    ) -> tuple[Attempt, User, Test] | None:
        row = await self.db.execute(
            select(Attempt, User, Test)
            .join(User, User.id == Attempt.user_id)
            .join(Test, Test.id == Attempt.test_id)
            .where(Attempt.id == attempt_id)
            .options(selectinload(Attempt.answers))
        )
        found = row.first()
        return (found[0], found[1], found[2]) if found is not None else None

    async def answers_with_questions(
        self, attempt_id: uuid.UUID
    ) -> list[tuple[Answer, Question]]:
        rows = await self.db.execute(
            select(Answer, Question)
            .join(Question, Question.id == Answer.question_id)
            .where(Answer.attempt_id == attempt_id)
        )
        return [(a, q) for a, q in rows.all()]

    # ── Umumiy ──
    def add(self, obj: object) -> None:
        self.db.add(obj)

    async def delete(self, obj: object) -> None:
        await self.db.delete(obj)

    async def flush(self) -> None:
        await self.db.flush()
