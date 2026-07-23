"""Vocabulary DTO'lari."""

from __future__ import annotations

import uuid
from datetime import date

from pydantic import BaseModel, ConfigDict, Field


class VocabSetIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = ""


class VocabWordIn(BaseModel):
    term: str = Field(min_length=1, max_length=120)
    translation: str = Field(min_length=1, max_length=200)
    transcription: str | None = None
    example: str | None = None


class VocabWordOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    set_id: uuid.UUID
    term: str
    translation: str
    transcription: str | None
    example: str | None
    audio_media_id: uuid.UUID | None
    image_media_id: uuid.UUID | None


class VocabSetOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: str


class ReviewCard(BaseModel):
    """SRS sessiyasidagi bitta karta."""

    word_id: uuid.UUID
    term: str
    translation: str
    transcription: str | None
    example: str | None
    audio_media_id: uuid.UUID | None


class ReviewGrade(BaseModel):
    word_id: uuid.UUID
    quality: int = Field(ge=0, le=5)


class ReviewResult(BaseModel):
    word_id: uuid.UUID
    next_due: date
    interval_days: int


class VocabStats(BaseModel):
    total_words: int
    learned: int  # kamida 1 marta muvaffaqiyatli takrorlangan
    due_today: int
