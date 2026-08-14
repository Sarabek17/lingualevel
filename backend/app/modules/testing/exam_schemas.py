"""Daraja imtihoni DTO'lari (kursant + o'qituvchi)."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.modules.testing.levels import ExamState, LevelState
from app.modules.testing.models import QuestionType
from app.modules.testing.schemas import QuestionCreate
from app.modules.users.models import CEFRLevel

# Mijoz talabi bo'yicha standart qiymatlar: 100 ta savol tushadi, 60% o'tish bali.
DEFAULT_DRAW_COUNT = 100
DEFAULT_PASS_THRESHOLD = 60


# ── Imtihon sozlamalari (o'qituvchi) ──
class ExamConfigIn(BaseModel):
    title: str | None = Field(default=None, max_length=200)
    pass_threshold: int = Field(default=DEFAULT_PASS_THRESHOLD, ge=1, le=100)
    draw_count: int = Field(default=DEFAULT_DRAW_COUNT, ge=1, le=500)
    time_limit_seconds: int | None = Field(default=None, ge=60, le=6 * 3600)
    max_attempts: int | None = Field(default=None, ge=1, le=50)
    shuffle_questions: bool = True


class ExamConfigOut(BaseModel):
    """Imtihonning o'qituvchi ko'radigan to'liq holati."""

    test_id: uuid.UUID
    level: CEFRLevel
    title: str
    pass_threshold: int
    draw_count: int
    time_limit_seconds: int | None
    max_attempts: int | None
    shuffle_questions: bool
    # Bank holati
    bank_size: int
    bank_ready: bool
    audio_questions: int
    type_counts: dict[str, int]
    correct_needed: int


class AdminLevelRow(BaseModel):
    """`/exams/admin/levels` — har daraja bo'yicha umumiy manzara."""

    level: CEFRLevel
    course_count: int
    lesson_count: int
    exam: ExamConfigOut | None
    # Statistika (imtihon bo'lsa)
    students_attempted: int = 0
    students_passed: int = 0


# ── Savol banki (o'qituvchi) ──
class BankQuestionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    type: QuestionType
    prompt: str
    media_id: uuid.UUID | None
    payload: dict
    points: int
    explanation: str | None
    topic_tag: str | None


class BankPage(BaseModel):
    items: list[BankQuestionOut]
    total: int
    page: int
    size: int


class BulkQuestionsIn(BaseModel):
    """Ommaviy yuklash — o'qituvchi bir vaqtda istalgancha savol qo'shadi."""

    questions: list[QuestionCreate] = Field(min_length=1, max_length=1000)


class BulkQuestionsOut(BaseModel):
    created: int
    bank_size: int
    bank_ready: bool
    skipped: list[str] = Field(default_factory=list)  # rad etilgan savollar sabablari


# ── Natijalar (o'qituvchi) ──
class ExamStudentResult(BaseModel):
    user_id: uuid.UUID
    full_name: str
    username: str
    attempts: int
    best_score: int
    correct_best: int  # eng yaxshi urinishda nechta savol to'g'ri
    passed: bool
    last_attempt_at: datetime


class ExamAttemptRow(BaseModel):
    attempt_id: uuid.UUID
    user_id: uuid.UUID
    full_name: str
    username: str
    score_percent: int
    correct_count: int
    question_count: int
    passed: bool
    status: str
    created_at: datetime


class ExamAttemptPage(BaseModel):
    items: list[ExamAttemptRow]
    total: int
    page: int
    size: int


class AttemptAnswerDetail(BaseModel):
    question_id: uuid.UUID
    type: QuestionType
    prompt: str
    media_id: uuid.UUID | None
    topic_tag: str | None
    response: dict
    correct_payload: dict  # to'g'ri javob (faqat o'qituvchiga)
    is_correct: bool | None
    points_awarded: float
    max_points: int


class ExamAttemptDetail(BaseModel):
    attempt_id: uuid.UUID
    level: CEFRLevel | None
    title: str
    user_id: uuid.UUID
    full_name: str
    username: str
    score_percent: int
    passed: bool
    pass_threshold: int
    correct_count: int
    question_count: int
    created_at: datetime
    answers: list[AttemptAnswerDetail]


# ── Kursant ko'rinishi ──
class StudentExamInfo(BaseModel):
    test_id: uuid.UUID
    title: str
    state: ExamState
    draw_count: int
    pass_threshold: int
    correct_needed: int
    time_limit_seconds: int | None
    max_attempts: int | None
    attempts_used: int
    best_score: int
    passed: bool


class StudentLevelOut(BaseModel):
    level: CEFRLevel
    state: LevelState
    accessible: bool
    course_ids: list[uuid.UUID]
    lessons_total: int
    lessons_completed: int
    exam: StudentExamInfo | None
    # Qulf sababi (UI'da tushuntirish uchun): qaysi darajadan o'tish kerak
    blocked_by_level: CEFRLevel | None = None
