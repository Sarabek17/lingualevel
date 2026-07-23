"""Users moduli DTO'lari (Pydantic). Kirish/chiqish alohida."""

from __future__ import annotations

import uuid
from datetime import date, datetime

from pydantic import BaseModel, ConfigDict, Field

from app.modules.users.models import CEFRLevel, UserRole


# ── Chiqish ──
class UserOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    username: str
    full_name: str
    role: UserRole
    level: CEFRLevel
    is_active: bool
    xp_total: int
    streak_days: int
    daily_xp_goal: int
    last_active_date: date | None
    created_at: datetime


# ── Kirish (admin foydalanuvchi yaratadi) ──
class UserCreate(BaseModel):
    username: str = Field(min_length=3, max_length=64, pattern=r"^[a-zA-Z0-9_.-]+$")
    full_name: str = Field(min_length=1, max_length=200)
    password: str = Field(min_length=6, max_length=128)
    role: UserRole = UserRole.student
    level: CEFRLevel = CEFRLevel.a1
    daily_xp_goal: int = Field(default=50, ge=10, le=500)


class UserUpdate(BaseModel):
    full_name: str | None = Field(default=None, min_length=1, max_length=200)
    role: UserRole | None = None
    level: CEFRLevel | None = None
    is_active: bool | None = None
    daily_xp_goal: int | None = Field(default=None, ge=10, le=500)


class PasswordReset(BaseModel):
    new_password: str = Field(min_length=6, max_length=128)


# ── Auth ──
class LoginRequest(BaseModel):
    username: str
    password: str


class TokenPair(BaseModel):
    access_token: str
    refresh_token: str
    token_type: str = "bearer"


class RefreshRequest(BaseModel):
    refresh_token: str
