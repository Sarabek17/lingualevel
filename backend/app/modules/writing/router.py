"""Writing HTTP endpoints — kursant topshiradi (asinxron), o'qituvchi tasdiqlaydi."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends

from app.core.deps import CurrentUser, DbSession, require_staff
from app.modules.testing.exam_service import LevelExamService
from app.modules.writing.schemas import TeacherReview, WritingOut, WritingSubmit
from app.modules.writing.service import WritingService

router = APIRouter(prefix="/writing", tags=["writing"])


@router.post("/submissions", response_model=WritingOut)
async def submit(payload: WritingSubmit, user: CurrentUser, db: DbSession) -> WritingOut:
    # Daraja imtihonidan o'tilmagan bo'lsa o'sha darajaning topshiriqlari ham yopiq
    if payload.lesson_id is not None:
        await LevelExamService(db).ensure_lesson_accessible(user, payload.lesson_id)
    sub = await WritingService(db).submit(user, payload)
    return WritingOut.model_validate(sub)


@router.get("/submissions/{submission_id}", response_model=WritingOut)
async def get_submission(
    submission_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> WritingOut:
    # Kursant o'zinikini; staff hammasi
    service = WritingService(db)
    if user.role.value in ("admin", "teacher"):
        sub = await service.get(submission_id)
    else:
        sub = await service.get_for_user(user, submission_id)
    return WritingOut.model_validate(sub)


# ── O'qituvchi ──
review_router = APIRouter(
    prefix="/writing/review", tags=["writing-review"], dependencies=[Depends(require_staff)]
)


@review_router.get("/queue", response_model=list[WritingOut])
async def review_queue(db: DbSession) -> list[WritingOut]:
    subs = await WritingService(db).list_review_queue()
    return [WritingOut.model_validate(s) for s in subs]


@review_router.post("/{submission_id}", response_model=WritingOut)
async def review_submission(
    submission_id: uuid.UUID, payload: TeacherReview, teacher: CurrentUser, db: DbSession
) -> WritingOut:
    sub = await WritingService(db).review(
        teacher, submission_id, payload.final_score, payload.teacher_comment
    )
    return WritingOut.model_validate(sub)
