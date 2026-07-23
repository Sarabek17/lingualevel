"""Writing DTO'lari."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.modules.ai.review_status import SubmissionStatus


class WritingSubmit(BaseModel):
    lesson_id: uuid.UUID | None = None
    prompt_text: str = ""
    text: str = Field(min_length=1)


class WritingOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    user_id: uuid.UUID
    lesson_id: uuid.UUID | None
    prompt_text: str
    text: str
    word_count: int
    status: SubmissionStatus
    ai_feedback: dict | None
    ai_score: int | None
    teacher_score: int | None
    final_score: int | None
    teacher_comment: str | None
    created_at: datetime


class TeacherReview(BaseModel):
    final_score: int = Field(ge=0, le=100)
    teacher_comment: str = ""
