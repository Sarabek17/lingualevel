"""Speaking service — topshirish (audio), AI natijasini saqlash, o'qituvchi tasdig'i."""

from __future__ import annotations

import uuid

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.events import SubmissionReviewed, bus
from app.core.exceptions import ConflictError, NotFoundError, PermissionError
from app.modules.ai.review_status import SubmissionStatus
from app.modules.ai.schemas import SpeakingReport
from app.modules.speaking.models import SpeakingSubmission
from app.modules.speaking.schemas import SpeakingSubmit
from app.modules.users.models import User

_EVALUATE_TASK = "app.modules.ai.tasks.evaluate_speaking"


class SpeakingService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def submit(self, user: User, data: SpeakingSubmit) -> SpeakingSubmission:
        submission = SpeakingSubmission(
            user_id=user.id,
            lesson_id=data.lesson_id,
            prompt_text=data.prompt_text,
            reference_text=data.reference_text,
            audio_media_id=data.audio_media_id,
            status=SubmissionStatus.pending,
        )
        self.db.add(submission)
        await self.db.flush()

        from app.worker import enqueue

        enqueue(_EVALUATE_TASK, str(submission.id))
        return submission

    async def get(self, submission_id: uuid.UUID) -> SpeakingSubmission:
        sub = await self.db.get(SpeakingSubmission, submission_id)
        if sub is None:
            raise NotFoundError("Topshiriq topilmadi")
        return sub

    async def get_for_user(self, user: User, submission_id: uuid.UUID) -> SpeakingSubmission:
        sub = await self.get(submission_id)
        if sub.user_id != user.id:
            raise PermissionError("Bu topshiriq sizga tegishli emas")
        return sub

    # ── AI task chaqiradi ──
    async def mark_processing(self, submission_id: uuid.UUID) -> SpeakingSubmission | None:
        sub = await self.get(submission_id)
        if sub.status != SubmissionStatus.pending:
            return None
        sub.status = SubmissionStatus.processing
        await self.db.flush()
        return sub

    async def apply_ai_report(
        self, submission_id: uuid.UUID, report: SpeakingReport
    ) -> SpeakingSubmission:
        sub = await self.get(submission_id)
        sub.transcript = report.transcript
        sub.ai_report = report.model_dump(mode="json")
        sub.ai_score = report.overall_score
        if settings.speaking_auto_approve:
            await self._finalize(sub, report.overall_score, reviewer=None)
        else:
            sub.status = SubmissionStatus.needs_review
        await self.db.flush()
        return sub

    async def mark_failed(self, submission_id: uuid.UUID) -> None:
        sub = await self.get(submission_id)
        sub.status = SubmissionStatus.failed
        await self.db.flush()

    # ── O'qituvchi ──
    async def review(
        self, teacher: User, submission_id: uuid.UUID, final_score: int, comment: str
    ) -> SpeakingSubmission:
        sub = await self.get(submission_id)
        if sub.status == SubmissionStatus.approved:
            raise ConflictError("Allaqachon tasdiqlangan")
        sub.teacher_score = final_score
        sub.teacher_comment = comment
        await self._finalize(sub, final_score, reviewer=teacher.id)
        await self.db.flush()
        await bus.publish(
            SubmissionReviewed(
                user_id=sub.user_id,
                kind="speaking",
                final_score=final_score,
                lesson_id=sub.lesson_id,
                teacher_comment=comment,
            )
        )
        return sub

    async def _finalize(
        self, sub: SpeakingSubmission, final_score: int, reviewer: uuid.UUID | None
    ) -> None:
        sub.final_score = final_score
        sub.reviewed_by = reviewer
        sub.status = SubmissionStatus.approved
        if sub.lesson_id is not None:
            from app.modules.path.service import PathService

            user = await self.db.get(User, sub.user_id)
            if user is not None:
                await PathService(self.db).on_activity_completed(
                    user, sub.lesson_id, final_score, activity_type="speaking"
                )

    async def list_review_queue(self) -> list[SpeakingSubmission]:
        rows = await self.db.scalars(
            select(SpeakingSubmission)
            .where(SpeakingSubmission.status == SubmissionStatus.needs_review)
            .order_by(desc(SpeakingSubmission.created_at))
        )
        return list(rows)
