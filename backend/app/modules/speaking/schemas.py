"""Speaking DTO'lari."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.modules.ai.review_status import SubmissionStatus


class SpeakingSubmit(BaseModel):
    lesson_id: uuid.UUID | None = None
    prompt_text: str = ""
    reference_text: str | None = None  # read-aloud uchun
    audio_media_id: uuid.UUID


class SpeakingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    lesson_id: uuid.UUID | None
    prompt_text: str
    reference_text: str | None
    audio_media_id: uuid.UUID
    status: SubmissionStatus
    transcript: str | None
    ai_report: dict | None
    ai_score: int | None
    teacher_score: int | None
    final_score: int | None
    teacher_comment: str | None
    created_at: datetime


class TeacherReview(BaseModel):
    final_score: int = Field(ge=0, le=100)
    teacher_comment: str = ""
