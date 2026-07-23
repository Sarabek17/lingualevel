"""Ochilish qoidalari — SOF FUNKSIYA (DB'siz), 100% unit-test qilinadi.

Duolingo uslubi: chiziqli yo'l. Birinchi dars doim ochiq; keyingi dars faqat
oldingisi tugatilganda ochiladi. Checkpoint darsi ham shu tartibda joylashgani
uchun alohida shart kerak emas — u tugatilmasa keyingi dars (modul boshi) ochilmaydi.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass

from app.modules.path.models import LessonState


@dataclass(frozen=True)
class StarRule:
    """Ball → yulduz. Masalan: >=100% → 3, >=90% → 2, o'tsa → 1."""

    three: int = 100
    two: int = 90
    one_is_pass: bool = True  # o'tish balidan yuqori bo'lsa kamida 1 yulduz


def stars_for_score(score_percent: int, pass_threshold: int, rule: StarRule = StarRule()) -> int:
    if score_percent >= rule.three:
        return 3
    if score_percent >= rule.two:
        return 2
    if score_percent >= pass_threshold:
        return 1
    return 0


def compute_states(
    ordered_lesson_ids: list[uuid.UUID],
    completed_ids: set[uuid.UUID],
) -> dict[uuid.UUID, LessonState]:
    """Yo'l bo'ylab har darsning holatini hisoblaydi.

    Qoida: index 0 — har doim ochiq; index i — oldingi dars tugatilgan bo'lsa ochiq.
    """
    states: dict[uuid.UUID, LessonState] = {}
    prev_completed = True  # birinchi dars uchun "oldingi" shartli tugatilgan
    for lesson_id in ordered_lesson_ids:
        if lesson_id in completed_ids:
            states[lesson_id] = LessonState.completed
            prev_completed = True
        elif prev_completed:
            states[lesson_id] = LessonState.unlocked
            prev_completed = False
        else:
            states[lesson_id] = LessonState.locked
            prev_completed = False
    return states


def next_lesson_to_unlock(
    ordered_lesson_ids: list[uuid.UUID],
    completed_ids: set[uuid.UUID],
    just_completed: uuid.UUID,
) -> uuid.UUID | None:
    """`just_completed` tugatilgach ochiladigan keyingi darsni qaytaradi (bo'lsa)."""
    try:
        idx = ordered_lesson_ids.index(just_completed)
    except ValueError:
        return None
    nxt_idx = idx + 1
    if nxt_idx >= len(ordered_lesson_ids):
        return None
    return ordered_lesson_ids[nxt_idx]
