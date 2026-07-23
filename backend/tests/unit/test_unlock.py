"""Ochilish qoidalari va yulduz hisoblash testlari."""

from __future__ import annotations

import uuid

from app.modules.path.models import LessonState
from app.modules.path.unlock import (
    compute_states,
    next_lesson_to_unlock,
    stars_for_score,
)


def _ids(n: int) -> list[uuid.UUID]:
    return [uuid.uuid4() for _ in range(n)]


def test_first_lesson_unlocked_rest_locked():
    ids = _ids(3)
    states = compute_states(ids, set())
    assert states[ids[0]] == LessonState.unlocked
    assert states[ids[1]] == LessonState.locked
    assert states[ids[2]] == LessonState.locked


def test_completing_unlocks_next():
    ids = _ids(3)
    states = compute_states(ids, {ids[0]})
    assert states[ids[0]] == LessonState.completed
    assert states[ids[1]] == LessonState.unlocked
    assert states[ids[2]] == LessonState.locked


def test_next_lesson_to_unlock():
    ids = _ids(3)
    assert next_lesson_to_unlock(ids, {ids[0]}, ids[0]) == ids[1]
    assert next_lesson_to_unlock(ids, set(ids), ids[2]) is None  # oxirgi dars


def test_stars():
    assert stars_for_score(100, 80) == 3
    assert stars_for_score(95, 80) == 2
    assert stars_for_score(85, 80) == 1
    assert stars_for_score(50, 80) == 0
