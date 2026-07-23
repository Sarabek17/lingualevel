"""Analitika DTO'lari."""

from __future__ import annotations

import uuid
from datetime import date, datetime

from pydantic import BaseModel

from app.modules.content.models import SkillType


class SkillScore(BaseModel):
    skill: SkillType
    avg_score: float
    attempts: int


class RecentActivity(BaseModel):
    lesson_id: uuid.UUID | None
    activity_type: str
    score_percent: int
    passed: bool
    occurred_at: datetime


class StudentDashboard(BaseModel):
    xp_total: int
    streak_days: int
    completed_lessons: int
    skill_scores: list[SkillScore]
    recent: list[RecentActivity]


class AdminStudentRow(BaseModel):
    user_id: uuid.UUID
    full_name: str
    username: str
    level: str
    xp_total: int
    streak_days: int
    completed_lessons: int
    last_active_date: date | None


class StuckStudent(BaseModel):
    user_id: uuid.UUID
    full_name: str
    lesson_id: uuid.UUID
    lesson_title: str
    attempts_count: int
    best_score: int


class WeakTopic(BaseModel):
    topic_tag: str
    total_answers: int
    correct_ratio: float
