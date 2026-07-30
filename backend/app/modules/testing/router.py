"""Testing HTTP endpoints — admin savol/test qurish + kursant urinishlari."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, status

from app.core.deps import CurrentUser, DbSession, require_staff
from app.modules.testing.schemas import (
    AttachQuestions,
    AttemptResultOut,
    AttemptStartOut,
    AttemptSubmit,
    QuestionAdminOut,
    QuestionCreate,
    TestCreate,
    TestOut,
)
from app.modules.testing.service import TestingService

# ── Admin ──
admin_router = APIRouter(
    prefix="/testing/admin", tags=["testing-admin"], dependencies=[Depends(require_staff)]
)


@admin_router.post(
    "/questions", response_model=QuestionAdminOut, status_code=status.HTTP_201_CREATED
)
async def create_question(payload: QuestionCreate, db: DbSession) -> QuestionAdminOut:
    return QuestionAdminOut.model_validate(await TestingService(db).create_question(payload))


@admin_router.get("/questions/{question_id}", response_model=QuestionAdminOut)
async def get_question(question_id: uuid.UUID, db: DbSession) -> QuestionAdminOut:
    return QuestionAdminOut.model_validate(await TestingService(db).get_question(question_id))


@admin_router.put("/questions/{question_id}", response_model=QuestionAdminOut)
async def update_question(
    question_id: uuid.UUID, payload: QuestionCreate, db: DbSession
) -> QuestionAdminOut:
    return QuestionAdminOut.model_validate(
        await TestingService(db).update_question(question_id, payload)
    )


@admin_router.post("/tests", response_model=TestOut, status_code=status.HTTP_201_CREATED)
async def create_test(payload: TestCreate, db: DbSession) -> TestOut:
    return TestOut.model_validate(await TestingService(db).create_test(payload))


@admin_router.get("/lessons/{lesson_id}/test", response_model=TestOut | None)
async def get_lesson_test(lesson_id: uuid.UUID, db: DbSession) -> TestOut | None:
    """Darsga biriktirilgan test (bo'lmasa null) — muharrir shu orqali topadi."""
    test = await TestingService(db).find_lesson_test(lesson_id)
    return TestOut.model_validate(test) if test is not None else None


@admin_router.post("/tests/{test_id}/questions", response_model=TestOut)
async def attach_questions(
    test_id: uuid.UUID, payload: AttachQuestions, db: DbSession
) -> TestOut:
    return TestOut.model_validate(
        await TestingService(db).attach_questions(test_id, payload.question_ids)
    )


# ── Kursant ──
router = APIRouter(prefix="/testing", tags=["testing"])


@router.post("/tests/{test_id}/attempts", response_model=AttemptStartOut)
async def start_attempt(test_id: uuid.UUID, user: CurrentUser, db: DbSession) -> AttemptStartOut:
    return await TestingService(db).start_attempt(user, test_id)


@router.post("/attempts/{attempt_id}/submit", response_model=AttemptResultOut)
async def submit_attempt(
    attempt_id: uuid.UUID, payload: AttemptSubmit, user: CurrentUser, db: DbSession
) -> AttemptResultOut:
    return await TestingService(db).submit_attempt(user, attempt_id, payload)
