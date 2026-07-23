"""Streak va nutq metrikalari testlari."""

from __future__ import annotations

from datetime import date

from app.modules.path.streak import update_streak
from app.modules.speaking.metrics import (
    fluency_score,
    read_aloud_accuracy,
    words_per_minute,
)


def test_streak_first_activity():
    out = update_streak(None, date(2026, 1, 10), 0)
    assert out.new_streak == 1 and out.counted_today


def test_streak_consecutive_day():
    out = update_streak(date(2026, 1, 9), date(2026, 1, 10), 5)
    assert out.new_streak == 6


def test_streak_same_day_no_change():
    out = update_streak(date(2026, 1, 10), date(2026, 1, 10), 5)
    assert out.new_streak == 5 and not out.counted_today


def test_streak_gap_resets():
    out = update_streak(date(2026, 1, 5), date(2026, 1, 10), 9)
    assert out.new_streak == 1


def test_words_per_minute():
    assert words_per_minute(150, 60) == 150.0
    assert words_per_minute(0, 0) == 0.0


def test_read_aloud_accuracy_perfect():
    acc, mis = read_aloud_accuracy("the cat sat", "the cat sat")
    assert acc == 100.0 and mis == []


def test_read_aloud_accuracy_partial():
    acc, mis = read_aloud_accuracy("the cat sat on the mat", "the cat on the mat")
    assert 0 < acc < 100


def test_fluency_ideal_range():
    assert fluency_score(130, 30) == 100


def test_fluency_too_short():
    assert fluency_score(130, 2) == 0
