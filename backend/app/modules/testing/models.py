"""Test dvigateli modellari: savollar, testlar, urinishlar, javoblar.

Bir test darsga bog'lanishi (lesson_exercise/checkpoint) yoki mustaqil bo'lishi
(placement/final) mumkin. To'g'ri javoblar `payload` (JSON) ichida — kursantga
HECH QACHON yuborilmaydi (grader faqat serverda ishlaydi).
"""

from __future__ import annotations

import enum
import uuid

from sqlalchemy import (
    Boolean,
    Enum,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.dialects.postgresql import JSONB
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base, SoftDeleteMixin, TimestampMixin, UUIDMixin
from app.modules.users.models import CEFRLevel


class QuestionType(str, enum.Enum):
    mcq_single = "mcq_single"
    mcq_multi = "mcq_multi"
    true_false = "true_false"
    gap_fill = "gap_fill"
    matching = "matching"
    ordering = "ordering"
    writing = "writing"  # AI + inson baholaydi
    speaking = "speaking"  # AI + inson baholaydi


# Avtomatik (grader bilan) tekshiriladigan turlar
AUTO_GRADED = {
    QuestionType.mcq_single,
    QuestionType.mcq_multi,
    QuestionType.true_false,
    QuestionType.gap_fill,
    QuestionType.matching,
    QuestionType.ordering,
}
# AI + inson baholaydigan (asinxron) turlar
MANUAL_GRADED = {QuestionType.writing, QuestionType.speaking}


class TestKind(str, enum.Enum):
    lesson_exercise = "lesson_exercise"
    checkpoint = "checkpoint"
    placement = "placement"
    final = "final"


class AttemptStatus(str, enum.Enum):
    in_progress = "in_progress"
    submitted = "submitted"  # avtomatik qism baholandi
    pending_review = "pending_review"  # AI/inson baholashini kutmoqda
    graded = "graded"  # to'liq baholandi


class Question(UUIDMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "questions"

    type: Mapped[QuestionType] = mapped_column(Enum(QuestionType, name="question_type"))
    prompt: Mapped[str] = mapped_column(Text, nullable=False)
    media_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("media_files.id", ondelete="SET NULL"), nullable=True
    )
    # Turga qarab tuzilma: variantlar, to'g'ri javob(lar), qabul qilinadigan matnlar...
    payload: Mapped[dict] = mapped_column(JSONB, default=dict, nullable=False)
    points: Mapped[int] = mapped_column(Integer, default=1, nullable=False)
    explanation: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Mavzu bo'yicha analitika uchun teg (masalan: "present_perfect")
    topic_tag: Mapped[str | None] = mapped_column(String(64), index=True, nullable=True)


class Test(UUIDMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "tests"

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    kind: Mapped[TestKind] = mapped_column(Enum(TestKind, name="test_kind"))
    # lesson_exercise/checkpoint uchun darsga bog'lanadi; placement/final uchun NULL
    lesson_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("lessons.id", ondelete="CASCADE"), index=True, nullable=True
    )
    # placement testi uchun: qaysi kursning yo'lini ochish kerakligi
    target_course_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("courses.id", ondelete="SET NULL"), nullable=True
    )
    # `final` (daraja imtihoni) uchun: qaysi CEFR darajasini yopadi. Bu imtihondan
    # o'tilmaguncha keyingi daraja kurslari ochilmaydi. Boshqa turlarda NULL.
    level: Mapped[CEFRLevel | None] = mapped_column(
        Enum(CEFRLevel, name="cefr_level"), index=True, nullable=True
    )
    pass_threshold: Mapped[int] = mapped_column(Integer, default=80, nullable=False)
    time_limit_seconds: Mapped[int | None] = mapped_column(Integer, nullable=True)
    max_attempts: Mapped[int | None] = mapped_column(Integer, nullable=True)  # NULL = cheksiz
    shuffle_questions: Mapped[bool] = mapped_column(Boolean, default=True, nullable=False)
    # Bankdan nechta savol tasodifiy tanlansin (NULL = hammasi). Ko'chirmachilikka qarshi.
    draw_count: Mapped[int | None] = mapped_column(Integer, nullable=True)

    questions: Mapped[list[TestQuestion]] = relationship(
        back_populates="test", order_by="TestQuestion.order_index", cascade="all, delete-orphan"
    )


class TestQuestion(UUIDMixin, Base):
    __tablename__ = "test_questions"
    __table_args__ = (UniqueConstraint("test_id", "question_id", name="uq_test_question"),)

    test_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("tests.id", ondelete="CASCADE"), index=True
    )
    question_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("questions.id", ondelete="CASCADE"), index=True
    )
    order_index: Mapped[int] = mapped_column(Integer, default=0)

    test: Mapped[Test] = relationship(back_populates="questions")
    question: Mapped[Question] = relationship(lazy="joined")


class Attempt(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "attempts"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    test_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("tests.id", ondelete="CASCADE"), index=True
    )
    status: Mapped[AttemptStatus] = mapped_column(
        Enum(AttemptStatus, name="attempt_status"), default=AttemptStatus.in_progress
    )
    # Ushbu urinishda taqdim etilgan savollar (draw_count tasodifiy tanlagani) — ballash uchun
    question_ids: Mapped[list] = mapped_column(JSONB, default=list)
    score_percent: Mapped[int] = mapped_column(Integer, default=0)
    passed: Mapped[bool] = mapped_column(Boolean, default=False)
    stars: Mapped[int] = mapped_column(Integer, default=0)  # 0-3 yulduz

    answers: Mapped[list[Answer]] = relationship(
        back_populates="attempt", cascade="all, delete-orphan"
    )


class Answer(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "answers"

    attempt_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("attempts.id", ondelete="CASCADE"), index=True
    )
    question_id: Mapped[uuid.UUID] = mapped_column(ForeignKey("questions.id", ondelete="CASCADE"))
    response: Mapped[dict] = mapped_column(JSONB, default=dict)
    is_correct: Mapped[bool | None] = mapped_column(Boolean, nullable=True)  # NULL = baholanmagan
    points_awarded: Mapped[float] = mapped_column(default=0.0)
    max_points: Mapped[int] = mapped_column(Integer, default=1)
    # AI/inson feedback (writing/speaking uchun)
    feedback: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    attempt: Mapped[Attempt] = relationship(back_populates="answers")
