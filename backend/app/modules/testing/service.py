"""Testing service — test qurish, urinish boshlash, baholash.

Avtomatik savollar grader'lar bilan bir zumda baholanadi. Baholangach, darsga
bog'liq bo'lsa, `PathService.on_activity_completed(...)` chaqiriladi (dars ochilishi,
XP, streak). writing/speaking savollari `pending_review` ga o'tadi — ularni
tegishli modullar AI + inson bilan baholaydi.
"""

from __future__ import annotations

import random
import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    AttemptLimitError,
    ConflictError,
    NotFoundError,
    PermissionError,
)
from app.modules.path.service import PathService
from app.modules.path.unlock import stars_for_score
from app.modules.testing.graders import get_grader
from app.modules.testing.models import (
    MANUAL_GRADED,
    Answer,
    Attempt,
    AttemptStatus,
    Question,
    Test,
    TestKind,
    TestQuestion,
)
from app.modules.testing.repository import TestingRepository
from app.modules.testing.sanitize import public_payload
from app.modules.testing.schemas import (
    AnswerResult,
    AttemptResultOut,
    AttemptStartOut,
    AttemptSubmit,
    QuestionCreate,
    QuestionPublic,
    TestCreate,
)
from app.modules.users.models import User

_KIND_TO_ACTIVITY = {
    TestKind.lesson_exercise: "lesson_exercise",
    TestKind.checkpoint: "checkpoint",
    TestKind.placement: "placement",
    TestKind.final: "final",
}


class TestingService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.repo = TestingRepository(db)

    # ── Admin: savollar ──
    async def create_question(self, data: QuestionCreate) -> Question:
        question = Question(**data.model_dump())
        self.repo.add(question)
        await self.repo.flush()
        return question

    async def get_question(self, question_id: uuid.UUID) -> Question:
        q = await self.repo.get_question(question_id)
        if q is None:
            raise NotFoundError("Savol topilmadi")
        return q

    async def update_question(self, question_id: uuid.UUID, data: QuestionCreate) -> Question:
        q = await self.get_question(question_id)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(q, field, value)
        await self.repo.flush()
        return q

    # ── Admin: testlar ──
    async def create_test(self, data: TestCreate) -> Test:
        test = Test(**data.model_dump())
        self.repo.add(test)
        await self.repo.flush()
        return test

    async def get_test(self, test_id: uuid.UUID) -> Test:
        test = await self.repo.get_test(test_id)
        if test is None:
            raise NotFoundError("Test topilmadi")
        return test

    async def find_lesson_test_id(self, lesson_id: uuid.UUID) -> uuid.UUID | None:
        """Darsga biriktirilgan mashq testining ID'si (frontend shu testni boshlaydi)."""
        test = await self.repo.get_test_by_lesson(lesson_id)
        return test.id if test is not None else None

    async def find_lesson_test(self, lesson_id: uuid.UUID) -> Test | None:
        """Darsga biriktirilgan test obyekti (muharrir uchun; bo'lmasa None)."""
        return await self.repo.get_test_by_lesson(lesson_id)

    async def attach_questions(self, test_id: uuid.UUID, question_ids: list[uuid.UUID]) -> Test:
        await self.get_test(test_id)
        order = await self.repo.max_order_in_test(test_id)
        for qid in question_ids:
            order += 1
            self.repo.add(TestQuestion(test_id=test_id, question_id=qid, order_index=order))
        await self.repo.flush()
        test = await self.repo.get_test_with_questions(test_id)
        assert test is not None
        return test

    # ── Kursant: urinish boshlash ──
    async def start_attempt(self, user: User, test_id: uuid.UUID) -> AttemptStartOut:
        test = await self.repo.get_test_with_questions(test_id)
        if test is None:
            raise NotFoundError("Test topilmadi")

        if test.max_attempts is not None:
            used = await self.repo.count_attempts(user.id, test_id)
            if used >= test.max_attempts:
                raise AttemptLimitError(
                    "Urinishlar soni tugadi", details={"max_attempts": test.max_attempts}
                )

        questions = [tq.question for tq in test.questions if not tq.question.is_deleted]
        if test.draw_count is not None and test.draw_count < len(questions):
            questions = random.sample(questions, test.draw_count)
        if test.shuffle_questions:
            random.shuffle(questions)

        attempt = Attempt(
            user_id=user.id,
            test_id=test_id,
            status=AttemptStatus.in_progress,
            question_ids=[str(q.id) for q in questions],
        )
        self.repo.add(attempt)
        await self.repo.flush()

        return AttemptStartOut(
            attempt_id=attempt.id,
            test_id=test.id,
            title=test.title,
            time_limit_seconds=test.time_limit_seconds,
            questions=[
                QuestionPublic(
                    id=q.id,
                    type=q.type,
                    prompt=q.prompt,
                    media_id=q.media_id,
                    payload=public_payload(q.type, q.payload),
                    points=q.points,
                )
                for q in questions
            ],
        )

    # ── Kursant: urinishni topshirish (baholash) ──
    async def submit_attempt(
        self, user: User, attempt_id: uuid.UUID, submission: AttemptSubmit
    ) -> AttemptResultOut:
        attempt = await self.repo.get_attempt_with_answers(attempt_id)
        if attempt is None:
            raise NotFoundError("Urinish topilmadi")
        if attempt.user_id != user.id:
            raise PermissionError("Bu urinish sizga tegishli emas")
        if attempt.status != AttemptStatus.in_progress:
            raise ConflictError("Urinish allaqachon topshirilgan", details={"code": "ALREADY_SUBMITTED"})

        test = await self.get_test(attempt.test_id)
        presented_ids = [uuid.UUID(x) for x in attempt.question_ids]
        questions = {q.id: q for q in await self.repo.get_questions(presented_ids)}
        responses = {a.question_id: a.response for a in submission.answers}

        total_max = 0.0
        total_awarded = 0.0
        has_manual = False
        results: list[AnswerResult] = []

        for qid in presented_ids:
            question = questions.get(qid)
            if question is None:
                continue
            response = responses.get(qid, {})
            answer = Answer(
                attempt_id=attempt.id,
                question_id=qid,
                response=response,
                max_points=question.points,
            )
            grader = get_grader(question.type)
            if grader is not None:
                score = grader.grade(question.payload, response, question.points)
                answer.is_correct = score.is_correct
                answer.points_awarded = score.awarded
                total_awarded += score.awarded
            elif question.type in MANUAL_GRADED:
                has_manual = True
                answer.is_correct = None
                answer.points_awarded = 0.0
                # AI baholash writing/speaking modullarida navbatga qo'yiladi
            self.repo.add(answer)
            total_max += question.points
            results.append(
                AnswerResult(
                    question_id=qid,
                    is_correct=answer.is_correct,
                    points_awarded=answer.points_awarded,
                    max_points=question.points,
                    explanation=question.explanation,
                )
            )

        score_percent = round(100 * total_awarded / total_max) if total_max else 0
        attempt.score_percent = score_percent
        attempt.stars = stars_for_score(score_percent, test.pass_threshold)

        progression = None
        if has_manual:
            attempt.status = AttemptStatus.pending_review
            attempt.passed = False
        else:
            attempt.status = AttemptStatus.graded
            attempt.passed = score_percent >= test.pass_threshold
            if test.lesson_id is not None:
                result = await PathService(self.db).on_activity_completed(
                    user,
                    test.lesson_id,
                    score_percent,
                    activity_type=_KIND_TO_ACTIVITY.get(test.kind, "lesson_exercise"),
                )
                progression = result.model_dump(mode="json")
                attempt.stars = max(attempt.stars, result.stars)
            elif test.kind == TestKind.placement and test.target_course_id is not None:
                # Darajalash testi: ball bo'yicha yo'lning boshini avtomatik ochamiz
                unlocked = await PathService(self.db).apply_placement(
                    user, test.target_course_id, score_percent
                )
                progression = {"placement_unlocked_lessons": unlocked}

        await self.repo.flush()

        return AttemptResultOut(
            attempt_id=attempt.id,
            status=attempt.status,
            score_percent=score_percent,
            passed=attempt.passed,
            stars=attempt.stars,
            results=results,
            progression=progression,
        )
