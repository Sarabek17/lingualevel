"""SM-2 SRS algoritmi testlari."""

from __future__ import annotations

from app.modules.vocab.sm2 import DEFAULT_EASE, SRSCard, review


def test_first_success_interval_1():
    card = SRSCard(repetitions=0, ease_factor=DEFAULT_EASE, interval_days=0)
    out = review(card, quality=5)
    assert out.repetitions == 1 and out.interval_days == 1


def test_second_success_interval_6():
    card = SRSCard(repetitions=1, ease_factor=DEFAULT_EASE, interval_days=1)
    out = review(card, quality=4)
    assert out.repetitions == 2 and out.interval_days == 6


def test_failure_resets():
    card = SRSCard(repetitions=5, ease_factor=2.5, interval_days=30)
    out = review(card, quality=1)
    assert out.repetitions == 0 and out.interval_days == 1


def test_ease_never_below_min():
    card = SRSCard(repetitions=0, ease_factor=1.3, interval_days=0)
    out = review(card, quality=0)
    assert out.ease_factor >= 1.3
