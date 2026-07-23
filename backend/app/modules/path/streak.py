"""Streak (ketma-ket faol kunlar) hisoblash — sof funksiya."""

from __future__ import annotations

from dataclasses import dataclass
from datetime import date, timedelta


@dataclass(frozen=True)
class StreakUpdate:
    new_streak: int
    counted_today: bool  # bugun birinchi marta faol bo'ldimi (XP bonus uchun)


def update_streak(last_active: date | None, today: date, current_streak: int) -> StreakUpdate:
    if last_active == today:
        return StreakUpdate(current_streak, counted_today=False)
    if last_active is not None and today - last_active == timedelta(days=1):
        return StreakUpdate(current_streak + 1, counted_today=True)
    # birinchi faoliyat yoki uzilish → 1 dan boshlanadi
    return StreakUpdate(1, counted_today=True)
