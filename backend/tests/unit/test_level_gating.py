"""Daraja imtihoni qulflash qoidalari (sof funksiyalar) testlari."""

from __future__ import annotations

from app.modules.testing.levels import (
    ExamState,
    LevelState,
    accessible_levels,
    bank_is_ready,
    can_start_exam,
    correct_needed,
    exam_state,
    level_state,
    next_level_after,
    sort_levels,
)
from app.modules.users.models import CEFRLevel as L

ALL = [L.a1, L.a2, L.b1, L.b2, L.c1]


def test_sort_levels_cefr_tartibida():
    assert sort_levels({L.b1, L.a1, L.c1, L.a2}) == [L.a1, L.a2, L.b1, L.c1]


def test_imtihonsiz_darajalar_bloklamaydi():
    """Hech bir darajaning imtihoni tayyor emas — hammasi ochiq (eski xatti-harakat)."""
    states = accessible_levels(ALL, gating_levels=set(), passed_levels=set())
    assert all(states.values())


def test_birinchi_daraja_doim_ochiq():
    states = accessible_levels(ALL, gating_levels={L.a1}, passed_levels=set())
    assert states[L.a1] is True
    assert states[L.a2] is False


def test_imtihondan_otmaguncha_keyingisi_yopiq():
    states = accessible_levels(ALL, gating_levels={L.a1, L.a2}, passed_levels=set())
    assert states == {L.a1: True, L.a2: False, L.b1: False, L.b2: False, L.c1: False}


def test_otgandan_keyin_keyingisi_ochiladi():
    states = accessible_levels(ALL, gating_levels={L.a1, L.a2}, passed_levels={L.a1})
    assert states[L.a2] is True
    assert states[L.b1] is False  # A2 imtihoni ham gating — hali o'tilmagan


def test_kaskad_yopilish():
    """A1 o'tilmagan bo'lsa, keyingi darajalarning imtihoni bo'lmasa ham hammasi yopiq."""
    states = accessible_levels(ALL, gating_levels={L.a1}, passed_levels=set())
    assert [states[lv] for lv in ALL] == [True, False, False, False, False]


def test_oraliq_darajada_imtihon_yoq():
    """A2 imtihoni sozlanmagan — A2 tugagach B1 avtomatik ochiq."""
    states = accessible_levels(ALL, gating_levels={L.a1, L.b1}, passed_levels={L.a1})
    assert states[L.a2] is True
    assert states[L.b1] is True
    assert states[L.b2] is False


def test_hamma_imtihon_otilgan():
    states = accessible_levels(ALL, gating_levels=set(ALL), passed_levels=set(ALL))
    assert all(states.values())


def test_next_level_after():
    assert next_level_after(L.a1, ALL) == L.a2
    assert next_level_after(L.c1, ALL) is None  # oxirgi daraja
    assert next_level_after(L.c2, ALL) is None  # ro'yxatda yo'q


# ── Imtihon holati ──
def _state(**kw) -> ExamState:
    base = {
        "accessible": True,
        "has_exam": True,
        "bank_ready": True,
        "lessons_total": 10,
        "lessons_completed": 10,
        "passed": False,
        "attempts_used": 0,
        "max_attempts": None,
    }
    base.update(kw)
    return exam_state(**base)


def test_exam_state_available():
    assert _state() == ExamState.available


def test_exam_state_imtihon_sozlanmagan():
    assert _state(has_exam=False) == ExamState.none


def test_exam_state_qulflangan_daraja():
    assert _state(accessible=False) == ExamState.locked


def test_exam_state_bank_tolmagan():
    assert _state(bank_ready=False) == ExamState.not_ready


def test_exam_state_darslar_tugallanmagan():
    assert _state(lessons_completed=7) == ExamState.lessons_incomplete
    # darsi umuman yo'q daraja — imtihon ma'nosiz
    assert _state(lessons_total=0, lessons_completed=0) == ExamState.lessons_incomplete


def test_exam_state_urinishlar_tugadi():
    assert _state(attempts_used=3, max_attempts=3) == ExamState.attempts_exhausted
    assert _state(attempts_used=2, max_attempts=3) == ExamState.available


def test_exam_state_otilgan_har_qanday_holatda_passed():
    assert _state(passed=True, lessons_completed=3) == ExamState.passed
    assert _state(passed=True, attempts_used=9, max_attempts=3) == ExamState.passed


def test_can_start_exam():
    assert can_start_exam(ExamState.available)
    assert can_start_exam(ExamState.passed)  # qayta topshirish mumkin
    assert not can_start_exam(ExamState.locked)
    assert not can_start_exam(ExamState.not_ready)
    assert not can_start_exam(ExamState.lessons_incomplete)
    assert not can_start_exam(ExamState.attempts_exhausted)


def test_level_state():
    assert level_state(accessible=False, passed=False, exam=ExamState.locked) == LevelState.locked
    assert level_state(accessible=True, passed=True, exam=ExamState.passed) == LevelState.passed
    assert (
        level_state(accessible=True, passed=False, exam=ExamState.available)
        == LevelState.exam_available
    )
    assert (
        level_state(accessible=True, passed=False, exam=ExamState.lessons_incomplete)
        == LevelState.in_progress
    )


# ── Bank / ball hisobi ──
def test_bank_is_ready():
    assert bank_is_ready(100, 100)
    assert bank_is_ready(250, 100)
    assert not bank_is_ready(99, 100)
    assert not bank_is_ready(100, 0)


def test_correct_needed():
    assert correct_needed(100, 60) == 60  # mijoz talabi: 100 tadan 60 tasi
    assert correct_needed(50, 60) == 30
    assert correct_needed(30, 60) == 18
    assert correct_needed(7, 60) == 5  # 4.2 → yuqoriga yaxlitlanadi
    assert correct_needed(0, 60) == 0
    assert correct_needed(10, 100) == 10
