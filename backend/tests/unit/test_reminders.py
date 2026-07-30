"""Eslatma matnlari rotatsiyasi — sof funksiyalar."""

from __future__ import annotations

from app.modules.notifications.reminders import (
    REMINDER_MESSAGES,
    STREAK_WARNINGS,
    pick_reminder,
    pick_streak_warning,
)


def test_pick_reminder_rotates_daily():
    seen = {pick_reminder(day) for day in range(len(REMINDER_MESSAGES))}
    assert len(seen) == len(REMINDER_MESSAGES)  # har kuni boshqa xabar


def test_pick_reminder_wraps_around():
    assert pick_reminder(0) == pick_reminder(len(REMINDER_MESSAGES))


def test_pick_streak_warning_formats_days():
    title, body = pick_streak_warning(0, 7)
    combined = title + body
    assert "7" in combined
    assert "{n}" not in combined


def test_pick_streak_warning_all_variants_format():
    for day in range(len(STREAK_WARNINGS)):
        title, body = pick_streak_warning(day, 12)
        assert "{n}" not in title + body
