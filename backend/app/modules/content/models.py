"""Kontent ierarxiyasi: Course → Module → Lesson → Section.

Darslar tartibi (order_index) kursant ko'radigan o'quv yo'lini hosil qiladi.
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


class SkillType(str, enum.Enum):
    listening = "listening"
    reading = "reading"
    writing = "writing"
    speaking = "speaking"
    grammar = "grammar"
    vocabulary = "vocabulary"
    mixed = "mixed"


class SectionType(str, enum.Enum):
    text = "text"
    audio = "audio"
    video = "video"
    pdf = "pdf"
    image = "image"
    writing = "writing"  # o'qituvchi yozgan insho topshirig'i (body = prompt)
    speaking = "speaking"  # gapirish topshirig'i (body = prompt, transcript = reference)
    game = "game"  # o'yinli mashq (payload = {game_type, data, config})


class PublishStatus(str, enum.Enum):
    draft = "draft"
    published = "published"


class Course(UUIDMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "courses"

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    level: Mapped[CEFRLevel] = mapped_column(
        Enum(CEFRLevel, name="cefr_level"), default=CEFRLevel.a1, nullable=False
    )
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    status: Mapped[PublishStatus] = mapped_column(
        Enum(PublishStatus, name="publish_status"), default=PublishStatus.draft, nullable=False
    )

    modules: Mapped[list[CourseModule]] = relationship(
        back_populates="course", order_by="CourseModule.order_index", cascade="all, delete-orphan"
    )


class CourseModule(UUIDMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "course_modules"

    course_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("courses.id", ondelete="CASCADE"), index=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="", nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    status: Mapped[PublishStatus] = mapped_column(
        Enum(PublishStatus, name="publish_status"), default=PublishStatus.draft, nullable=False
    )

    course: Mapped[Course] = relationship(back_populates="modules")
    lessons: Mapped[list[Lesson]] = relationship(
        back_populates="module", order_by="Lesson.order_index", cascade="all, delete-orphan"
    )


class Lesson(UUIDMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "lessons"

    module_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("course_modules.id", ondelete="CASCADE"), index=True, nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    skill: Mapped[SkillType] = mapped_column(
        Enum(SkillType, name="skill_type"), default=SkillType.mixed, nullable=False
    )
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    # Modul oxiridagi checkpoint darsi — o'tmaguncha keyingi modul ochilmaydi
    is_checkpoint: Mapped[bool] = mapped_column(Boolean, default=False, nullable=False)
    pass_threshold: Mapped[int] = mapped_column(Integer, default=80, nullable=False)
    xp_reward: Mapped[int] = mapped_column(Integer, default=10, nullable=False)
    status: Mapped[PublishStatus] = mapped_column(
        Enum(PublishStatus, name="publish_status"), default=PublishStatus.draft, nullable=False
    )

    module: Mapped[CourseModule] = relationship(back_populates="lessons")
    sections: Mapped[list[LessonSection]] = relationship(
        back_populates="lesson", order_by="LessonSection.order_index", cascade="all, delete-orphan"
    )


class LessonSection(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "lesson_sections"
    __table_args__ = (UniqueConstraint("lesson_id", "order_index", name="uq_section_order"),)

    lesson_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("lessons.id", ondelete="CASCADE"), index=True, nullable=False
    )
    type: Mapped[SectionType] = mapped_column(Enum(SectionType, name="section_type"), nullable=False)
    order_index: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    # Matnli bo'lim uchun kontent (rich text/markdown); media bo'lim uchun bo'sh
    body: Mapped[str] = mapped_column(Text, default="", nullable=False)
    # Audio/video/pdf/image bo'lim uchun media faylga havola
    media_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("media_files.id", ondelete="SET NULL"), nullable=True
    )
    # Listening uchun audio transkripti (javobdan keyin ko'rsatiladi)
    transcript: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Game bo'lim manbasi: {game_type: str, data: {pairs|sentences}, config: {...}}
    payload: Mapped[dict | None] = mapped_column(JSONB, nullable=True)

    lesson: Mapped[Lesson] = relationship(back_populates="sections")
