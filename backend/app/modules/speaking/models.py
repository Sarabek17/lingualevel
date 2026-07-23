"""Speaking topshirig'i — audio, Whisper transkripti, metrikalar, AI+inson bahosi."""

from __future__ import annotations

import uuid

from sqlalchemy import Enum, ForeignKey, Integer, Text
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, TimestampMixin, UUIDMixin
from app.modules.ai.review_status import SubmissionStatus


class SpeakingSubmission(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "speaking_submissions"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    lesson_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("lessons.id", ondelete="SET NULL"), nullable=True, index=True
    )
    prompt_text: Mapped[str] = mapped_column(Text, default="")
    # Read-aloud topshirig'ida o'qilishi kerak bo'lgan matn (aniqlik uchun)
    reference_text: Mapped[str | None] = mapped_column(Text, nullable=True)
    audio_media_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("media_files.id", ondelete="CASCADE")
    )

    status: Mapped[SubmissionStatus] = mapped_column(
        Enum(SubmissionStatus, name="submission_status"), default=SubmissionStatus.pending
    )
    transcript: Mapped[str | None] = mapped_column(Text, nullable=True)
    ai_report: Mapped[dict | None] = mapped_column(JSONB, nullable=True)
    ai_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    teacher_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    final_score: Mapped[int | None] = mapped_column(Integer, nullable=True)
    teacher_comment: Mapped[str | None] = mapped_column(Text, nullable=True)
    reviewed_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
