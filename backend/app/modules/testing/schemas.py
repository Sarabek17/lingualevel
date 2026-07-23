"""Testing moduli DTO'lari."""

from __future__ import annotations

import uuid

from pydantic import BaseModel, ConfigDict, Field

from app.modules.testing.models import AttemptStatus, QuestionType, TestKind


# ── Savol (admin) ──
class QuestionCreate(BaseModel):
    type: QuestionType
    prompt: str = Field(min_length=1)
    media_id: uuid.UUID | None = None
    payload: dict = Field(default_factory=dict)
    points: int = Field(default=1, ge=1, le=100)
    explanation: str | None = None
    topic_tag: str | None = None


class QuestionAdminOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    type: QuestionType
    prompt: str
    media_id: uuid.UUID | None
    payload: dict  # to'liq (javob bilan) — faqat admin ko'radi
    points: int
    explanation: str | None
    topic_tag: str | None


class QuestionPublic(BaseModel):
    """Kursantga yuboriladigan — javobsiz."""

    id: uuid.UUID
    type: QuestionType
    prompt: str
    media_id: uuid.UUID | None
    payload: dict  # tozalangan (public_payload)
    points: int


# ── Test (admin) ──
class TestCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    kind: TestKind = TestKind.lesson_exercise
    lesson_id: uuid.UUID | None = None
    target_course_id: uuid.UUID | None = None  # placement testi uchun
    pass_threshold: int = Field(default=80, ge=0, le=100)
    time_limit_seconds: int | None = None
    max_attempts: int | None = Field(default=None, ge=1)
    shuffle_questions: bool = True
    draw_count: int | None = Field(default=None, ge=1)


class TestOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    kind: TestKind
    lesson_id: uuid.UUID | None
    target_course_id: uuid.UUID | None
    pass_threshold: int
    time_limit_seconds: int | None
    max_attempts: int | None
    shuffle_questions: bool
    draw_count: int | None


class AttachQuestions(BaseModel):
    question_ids: list[uuid.UUID]


# ── Urinish (kursant) ──
class AttemptStartOut(BaseModel):
    attempt_id: uuid.UUID
    test_id: uuid.UUID
    title: str
    time_limit_seconds: int | None
    questions: list[QuestionPublic]


class AnswerSubmit(BaseModel):
    question_id: uuid.UUID
    response: dict = Field(default_factory=dict)


class AttemptSubmit(BaseModel):
    answers: list[AnswerSubmit]


class AnswerResult(BaseModel):
    question_id: uuid.UUID
    is_correct: bool | None  # None = AI/inson baholaydi (writing/speaking)
    points_awarded: float
    max_points: int
    explanation: str | None = None


class AttemptResultOut(BaseModel):
    attempt_id: uuid.UUID
    status: AttemptStatus
    score_percent: int
    passed: bool
    stars: int
    results: list[AnswerResult]
    # Progressiya natijasi (path modulidan) — faqat darsga bog'liq testlarda
    progression: dict | None = None
