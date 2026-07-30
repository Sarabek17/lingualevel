"""Content moduli DTO'lari."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict, Field

from app.modules.content.models import PublishStatus, SectionType, SkillType
from app.modules.users.models import CEFRLevel


# ── Section ──
class SectionIn(BaseModel):
    type: SectionType
    order_index: int = 0
    body: str = ""
    media_id: uuid.UUID | None = None
    transcript: str | None = None
    # Game bo'lim manbasi: {game_type, data, config}
    payload: dict | None = None


class SectionOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    type: SectionType
    order_index: int
    body: str
    media_id: uuid.UUID | None
    transcript: str | None
    payload: dict | None = None


# ── Lesson ──
class LessonIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    skill: SkillType = SkillType.mixed
    order_index: int = 0
    is_checkpoint: bool = False
    pass_threshold: int = Field(default=80, ge=0, le=100)
    xp_reward: int = Field(default=10, ge=0, le=1000)


class LessonOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    module_id: uuid.UUID
    title: str
    skill: SkillType
    order_index: int
    is_checkpoint: bool
    pass_threshold: int
    xp_reward: int
    status: PublishStatus


class LessonDetailOut(LessonOut):
    sections: list[SectionOut] = []


# ── Module ──
class ModuleIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = ""
    order_index: int = 0


class ModuleOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    course_id: uuid.UUID
    title: str
    description: str
    order_index: int
    status: PublishStatus


# ── Course ──
class CourseIn(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    description: str = ""
    level: CEFRLevel = CEFRLevel.a1
    order_index: int = 0


class CourseOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    title: str
    description: str
    level: CEFRLevel
    order_index: int
    status: PublishStatus
    created_at: datetime


# ── Tartibni o'zgartirish (drag-drop) ──
class ReorderItem(BaseModel):
    id: uuid.UUID
    order_index: int


class ReorderRequest(BaseModel):
    items: list[ReorderItem]


class PublishRequest(BaseModel):
    status: PublishStatus
