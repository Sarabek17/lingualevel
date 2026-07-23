"""Nishon (badge) qoidalari — sof deklarativ. Seed skripti shu kodlarni yaratadi."""

from __future__ import annotations

from collections.abc import Callable
from dataclasses import dataclass


@dataclass(frozen=True)
class BadgeContext:
    total_completed: int
    streak_days: int
    xp_total: int
    vocab_learned: int = 0


@dataclass(frozen=True)
class BadgeRule:
    code: str
    title: str
    description: str
    icon: str
    condition: Callable[[BadgeContext], bool]


BADGE_RULES: list[BadgeRule] = [
    BadgeRule("first_lesson", "Birinchi qadam", "Birinchi darsni tugatding", "flag",
              lambda c: c.total_completed >= 1),
    BadgeRule("lessons_10", "10 dars", "10 ta darsni tugatding", "book",
              lambda c: c.total_completed >= 10),
    BadgeRule("lessons_50", "50 dars", "50 ta darsni tugatding", "books",
              lambda c: c.total_completed >= 50),
    BadgeRule("streak_7", "7 kunlik streak", "7 kun ketma-ket shug'ullanding", "fire",
              lambda c: c.streak_days >= 7),
    BadgeRule("streak_30", "30 kunlik streak", "30 kun ketma-ket shug'ullanding", "fire",
              lambda c: c.streak_days >= 30),
    BadgeRule("xp_1000", "1000 XP", "1000 XP to'plading", "star",
              lambda c: c.xp_total >= 1000),
    BadgeRule("vocab_100", "100 so'z", "100 ta so'zni o'rganding", "vocabulary",
              lambda c: c.vocab_learned >= 100),
]

BADGE_BY_CODE: dict[str, BadgeRule] = {rule.code: rule for rule in BADGE_RULES}


def newly_earned(ctx: BadgeContext, owned_codes: set[str]) -> list[BadgeRule]:
    """Shart bajarilgan, lekin hali berilmagan nishonlar."""
    return [
        rule
        for rule in BADGE_RULES
        if rule.code not in owned_codes and rule.condition(ctx)
    ]
