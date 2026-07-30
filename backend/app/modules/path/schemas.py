"""Path moduli DTO'lari."""

from __future__ import annotations

import uuid

from pydantic import BaseModel, ConfigDict, Field

from app.modules.content.models import SkillType
from app.modules.content.schemas import LessonDetailOut
from app.modules.path.models import LessonState


class PathNodeOut(BaseModel):
    lesson_id: uuid.UUID
    title: str
    skill: SkillType
    is_checkpoint: bool
    state: LessonState
    stars: int
    best_score: int


class PathModuleOut(BaseModel):
    module_id: uuid.UUID
    title: str
    order_index: int
    lessons: list[PathNodeOut]


class LearningPathOut(BaseModel):
    course_id: uuid.UUID
    course_title: str
    modules: list[PathModuleOut]
    completed_count: int
    total_count: int


class StudentLessonOut(LessonDetailOut):
    """Kursant ko'radigan dars: kontent + biriktirilgan mashq testining ID'si."""

    test_id: uuid.UUID | None = None


class BadgeOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    code: str
    title: str
    description: str
    icon: str


class GameResultIn(BaseModel):
    """O'yin tugagach kursant yuboradigan natija."""

    score_percent: int = Field(ge=0, le=100)


class ProgressionResult(BaseModel):
    """Faoliyat tugagach qaytadigan natija — natija sahifasida ko'rsatiladi."""

    lesson_completed: bool
    stars: int
    xp_gained: int
    xp_total: int
    streak_days: int
    unlocked_lesson_id: uuid.UUID | None
    new_badges: list[BadgeOut]


class LeaderboardEntry(BaseModel):
    user_id: uuid.UUID
    full_name: str
    xp_total: int
    streak_days: int
    rank: int


class GamificationSummary(BaseModel):
    xp_total: int
    streak_days: int
    daily_xp_goal: int
    xp_today: int
    goal_reached_today: bool
    badges: list[BadgeOut]
