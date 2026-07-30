"""Writing service — topshirish, AI natijasini saqlash, o'qituvchi tasdig'i.

Yakuniy baho odam nazoratidan o'tadi (LOYIHA_REJASI 4.7). `writing_auto_approve=True`
bo'lsagina AI bahosi to'g'ridan-to'g'ri yakuniy bo'ladi.
"""

from __future__ import annotations

import uuid

from sqlalchemy import desc, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.events import SubmissionReviewed, bus
from app.core.exceptions import ConflictError, NotFoundError, PermissionError
from app.modules.ai.review_status import SubmissionStatus
from app.modules.ai.schemas import WritingFeedback
from app.modules.users.models import User
from app.modules.writing.models import WritingSubmission
from app.modules.writing.schemas import WritingSubmit

_EVALUATE_TASK = "app.modules.ai.tasks.evaluate_writing"


class WritingService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    async def submit(self, user: User, data: WritingSubmit) -> WritingSubmission:
        submission = WritingSubmission(
            user_id=user.id,
            lesson_id=data.lesson_id,
            prompt_text=data.prompt_text,
            text=data.text,
            word_count=len(data.text.split()),
            status=SubmissionStatus.pending,
        )
        self.db.add(submission)
        await self.db.flush()

        # AI baholashni navbatga qo'yamiz (import siklini oldini olib, nomi bo'yicha)
        from app.worker import enqueue

        enqueue(_EVALUATE_TASK, str(submission.id))
        return submission

    async def get(self, submission_id: uuid.UUID) -> WritingSubmission:
        sub = await self.db.get(WritingSubmission, submission_id)
        if sub is None:
            raise NotFoundError("Topshiriq topilmadi")
        return sub

    async def get_for_user(self, user: User, submission_id: uuid.UUID) -> WritingSubmission:
        sub = await self.get(submission_id)
        if sub.user_id != user.id:
            raise PermissionError("Bu topshiriq sizga tegishli emas")
        return sub

    # ── AI task chaqiradi ──
    async def mark_processing(self, submission_id: uuid.UUID) -> WritingSubmission | None:
        sub = await self.get(submission_id)
        if sub.status != SubmissionStatus.pending:  # idempotent: allaqachon ishlangan
            return None
        sub.status = SubmissionStatus.processing
        await self.db.flush()
        return sub

    async def apply_ai_feedback(
        self, submission_id: uuid.UUID, feedback: WritingFeedback
    ) -> WritingSubmission:
        sub = await self.get(submission_id)
        sub.ai_feedback = feedback.model_dump(mode="json")
        sub.ai_score = feedback.overall_score
        if settings.writing_auto_approve:
            await self._finalize(sub, feedback.overall_score, reviewer=None)
        else:
            sub.status = SubmissionStatus.needs_review
        await self.db.flush()
        return sub

    async def mark_failed(self, submission_id: uuid.UUID) -> None:
        sub = await self.get(submission_id)
        sub.status = SubmissionStatus.failed
        await self.db.flush()

    # ── O'qituvchi tasdig'i ──
    async def review(
        self, teacher: User, submission_id: uuid.UUID, final_score: int, comment: str
    ) -> WritingSubmission:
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
                kind="writing",
                final_score=final_score,
                lesson_id=sub.lesson_id,
                teacher_comment=comment,
            )
        )
        return sub

    async def _finalize(
        self, sub: WritingSubmission, final_score: int, reviewer: uuid.UUID | None
    ) -> None:
        sub.final_score = final_score
        sub.reviewed_by = reviewer
        sub.status = SubmissionStatus.approved
        # Progressiya: darsga bog'liq bo'lsa, o'quv yo'lini yangilaymiz
        if sub.lesson_id is not None:
            from app.modules.path.service import PathService
            from app.modules.users.models import User as UserModel

            user = await self.db.get(UserModel, sub.user_id)
            if user is not None:
                await PathService(self.db).on_activity_completed(
                    user, sub.lesson_id, final_score, activity_type="writing"
                )

    async def list_review_queue(self) -> list[WritingSubmission]:
        rows = await self.db.scalars(
            select(WritingSubmission)
            .where(WritingSubmission.status == SubmissionStatus.needs_review)
            .order_by(desc(WritingSubmission.created_at))
        )
        return list(rows)
