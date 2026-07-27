"""Foydalanuvchi modeli. Guruhlar YO'Q — har kursant yakka o'quv yo'lida."""

from __future__ import annotations

import enum
from datetime import date

from sqlalchemy import Date, Enum, Integer, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, SoftDeleteMixin, TimestampMixin, UUIDMixin


class UserRole(str, enum.Enum):
    admin = "admin"
    teacher = "teacher"
    student = "student"


class CEFRLevel(str, enum.Enum):
    a1 = "A1"
    a2 = "A2"
    b1 = "B1"
    b2 = "B2"
    c1 = "C1"
    c2 = "C2"


class User(UUIDMixin, TimestampMixin, SoftDeleteMixin, Base):
    __tablename__ = "users"

    username: Mapped[str] = mapped_column(String(64), unique=True, index=True, nullable=False)
    full_name: Mapped[str] = mapped_column(String(200), nullable=False)
    password_hash: Mapped[str] = mapped_column(String(255), nullable=False)
    role: Mapped[UserRole] = mapped_column(
        Enum(UserRole, name="user_role"), default=UserRole.student, nullable=False
    )
    level: Mapped[CEFRLevel] = mapped_column(
        Enum(CEFRLevel, name="cefr_level"), default=CEFRLevel.a1, nullable=False
    )
    is_active: Mapped[bool] = mapped_column(default=True, nullable=False)

    # Gamifikatsiya (Duolingo uslubi)
    xp_total: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    xp_today: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    streak_days: Mapped[int] = mapped_column(Integer, default=0, nullable=False)
    daily_xp_goal: Mapped[int] = mapped_column(Integer, default=50, nullable=False)
    last_active_date: Mapped[date | None] = mapped_column(Date, nullable=True)

    def __repr__(self) -> str:
        return f"<User {self.username} ({self.role.value})>"
