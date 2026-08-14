"""Speaking HTTP endpoints — kursant audio topshiradi (asinxron baholash)."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends

from app.core.deps import CurrentUser, DbSession, require_staff
from app.modules.speaking.schemas import SpeakingOut, SpeakingSubmit, TeacherReview
from app.modules.testing.exam_service import LevelExamService
from app.modules.speaking.service import SpeakingService

router = APIRouter(prefix="/speaking", tags=["speaking"])


@router.post("/submissions", response_model=SpeakingOut)
async def submit(payload: SpeakingSubmit, user: CurrentUser, db: DbSession) -> SpeakingOut:
    # Daraja imtihonidan o'tilmagan bo'lsa o'sha darajaning topshiriqlari ham yopiq
    if payload.lesson_id is not None:
        await LevelExamService(db).ensure_lesson_accessible(user, payload.lesson_id)
    sub = await SpeakingService(db).submit(user, payload)
    return SpeakingOut.model_validate(sub)


@router.get("/submissions/{submission_id}", response_model=SpeakingOut)
async def get_submission(
    submission_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> SpeakingOut:
    service = SpeakingService(db)
    if user.role.value in ("admin", "teacher"):
        sub = await service.get(submission_id)
    else:
        sub = await service.get_for_user(user, submission_id)
    return SpeakingOut.model_validate(sub)


# ── O'qituvchi ──
review_router = APIRouter(
    prefix="/speaking/review", tags=["speaking-review"], dependencies=[Depends(require_staff)]
)


@review_router.get("/queue", response_model=list[SpeakingOut])
async def review_queue(db: DbSession) -> list[SpeakingOut]:
    subs = await SpeakingService(db).list_review_queue()
    return [SpeakingOut.model_validate(s) for s in subs]


@review_router.post("/{submission_id}", response_model=SpeakingOut)
async def review_submission(
    submission_id: uuid.UUID, payload: TeacherReview, teacher: CurrentUser, db: DbSession
) -> SpeakingOut:
    sub = await SpeakingService(db).review(
        teacher, submission_id, payload.final_score, payload.teacher_comment
    )
    return SpeakingOut.model_validate(sub)
