"""Vocabulary: so'z to'plamlari, so'zlar, kursantning SRS progressi."""

from __future__ import annotations

import uuid
from datetime import date, datetime

from sqlalchemy import (
    Date,
    DateTime,
    Float,
    ForeignKey,
    Integer,
    String,
    Text,
    UniqueConstraint,
)
from sqlalchemy.orm import Mapped, mapped_column, relationship

from app.core.db import Base, SoftDeleteMixin, TimestampMixin, UUIDMixin


class VocabSet(UUIDMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "vocab_sets"

    title: Mapped[str] = mapped_column(String(200), nullable=False)
    description: Mapped[str] = mapped_column(Text, default="")

    words: Mapped[list[VocabWord]] = relationship(
        back_populates="vocab_set", cascade="all, delete-orphan"
    )


class VocabWord(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "vocab_words"

    set_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("vocab_sets.id", ondelete="CASCADE"), index=True
    )
    term: Mapped[str] = mapped_column(String(120), nullable=False)
    translation: Mapped[str] = mapped_column(String(200), nullable=False)
    transcription: Mapped[str | None] = mapped_column(String(120), nullable=True)
    example: Mapped[str | None] = mapped_column(Text, nullable=True)
    # Piper TTS generatsiya qilgan talaffuz audiosi (ixtiyoriy)
    audio_media_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("media_files.id", ondelete="SET NULL"), nullable=True
    )
    image_media_id: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("media_files.id", ondelete="SET NULL"), nullable=True
    )

    vocab_set: Mapped[VocabSet] = relationship(back_populates="words")


class UserVocabProgress(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "user_vocab_progress"
    __table_args__ = (UniqueConstraint("user_id", "word_id", name="uq_user_word"),)

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True
    )
    word_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("vocab_words.id", ondelete="CASCADE"), index=True
    )
    repetitions: Mapped[int] = mapped_column(Integer, default=0)
    ease_factor: Mapped[float] = mapped_column(Float, default=2.5)
    interval_days: Mapped[int] = mapped_column(Integer, default=0)
    due_date: Mapped[date] = mapped_column(Date, index=True)
    last_reviewed: Mapped[datetime | None] = mapped_column(DateTime(timezone=True), nullable=True)
