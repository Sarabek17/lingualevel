"""Daraja imtihoni qoidalari — SOF FUNKSIYALAR (DB'siz), 100% unit-test qilinadi.

Qoida (mijoz talabi): kursant darajani (masalan A1) tugatgach 100 ta savolli imtihon
topshiradi; kamida 60% to'g'ri javob bersa keyingi daraja (A2) ochiladi. Ayni qoida
barcha darajalarga taalluqli.

Muhim tamoyil: **imtihoni sozlanmagan daraja keyingisini bloklamaydi.** Shu tufayli
o'qituvchi imtihonni tayyorlamagunicha mavjud kursantlar qulfda qolmaydi; imtihon
tayyor bo'lishi bilan gating avtomatik yoqiladi.
"""

from __future__ import annotations

import enum

from app.modules.users.models import CEFRLevel

# CEFR darajalarining rasmiy ketma-ketligi
LEVEL_ORDER: tuple[CEFRLevel, ...] = (
    CEFRLevel.a1,
    CEFRLevel.a2,
    CEFRLevel.b1,
    CEFRLevel.b2,
    CEFRLevel.c1,
    CEFRLevel.c2,
)

_RANK = {level: i for i, level in enumerate(LEVEL_ORDER)}


class ExamState(str, enum.Enum):
    """Kursant uchun daraja imtihonining holati."""

    none = "none"  # imtihon umuman sozlanmagan
    locked = "locked"  # oldingi daraja imtihonidan o'tilmagan
    not_ready = "not_ready"  # bankda savol yetarli emas (o'qituvchi to'ldirmoqda)
    lessons_incomplete = "lessons_incomplete"  # darajaning darslari tugatilmagan
    available = "available"  # topshirish mumkin
    attempts_exhausted = "attempts_exhausted"  # urinishlar tugagan
    passed = "passed"  # o'tilgan


class LevelState(str, enum.Enum):
    """Kurslar sahifasida ko'rsatiladigan daraja holati."""

    locked = "locked"
    in_progress = "in_progress"
    exam_available = "exam_available"
    passed = "passed"


def sort_levels(levels: set[CEFRLevel] | list[CEFRLevel]) -> list[CEFRLevel]:
    """Darajalarni CEFR tartibida saralaydi (takrorlarsiz)."""
    return sorted(set(levels), key=lambda level: _RANK[level])


def accessible_levels(
    ordered_levels: list[CEFRLevel],
    gating_levels: set[CEFRLevel],
    passed_levels: set[CEFRLevel],
) -> dict[CEFRLevel, bool]:
    """Har daraja kursantga ochiqmi — kaskad hisob.

    * `ordered_levels` — kontenti bor darajalar, CEFR tartibida.
    * `gating_levels` — imtihoni TAYYOR (shu bois keyingisini bloklaydigan) darajalar.
    * `passed_levels` — kursant imtihonidan o'tgan darajalar.

    Birinchi daraja doim ochiq. Keyingisi oldingisi ochiq bo'lgan VA (oldingisi
    gating emas YOKI o'tilgan) bo'lsa ochiladi. Bitta yopilsa — keyingilari ham yopiq.
    """
    states: dict[CEFRLevel, bool] = {}
    is_open = True
    for level in ordered_levels:
        states[level] = is_open
        if is_open and level in gating_levels and level not in passed_levels:
            is_open = False
    return states


def next_level_after(level: CEFRLevel, ordered_levels: list[CEFRLevel]) -> CEFRLevel | None:
    """Kontenti bor darajalar ro'yxatida `level` dan keyingi daraja (bo'lsa)."""
    try:
        idx = ordered_levels.index(level)
    except ValueError:
        return None
    nxt = idx + 1
    return ordered_levels[nxt] if nxt < len(ordered_levels) else None


def exam_state(
    *,
    accessible: bool,
    has_exam: bool,
    bank_ready: bool,
    lessons_total: int,
    lessons_completed: int,
    passed: bool,
    attempts_used: int,
    max_attempts: int | None,
) -> ExamState:
    """Daraja imtihonining kursant uchun holati."""
    if not has_exam:
        return ExamState.none
    if not accessible:
        return ExamState.locked
    if passed:
        return ExamState.passed
    if not bank_ready:
        return ExamState.not_ready
    if lessons_total <= 0 or lessons_completed < lessons_total:
        return ExamState.lessons_incomplete
    if max_attempts is not None and attempts_used >= max_attempts:
        return ExamState.attempts_exhausted
    return ExamState.available


def level_state(*, accessible: bool, passed: bool, exam: ExamState) -> LevelState:
    """Kurslar sahifasidagi daraja nishoni uchun umumlashtirilgan holat."""
    if not accessible:
        return LevelState.locked
    if passed:
        return LevelState.passed
    if exam == ExamState.available:
        return LevelState.exam_available
    return LevelState.in_progress


def can_start_exam(state: ExamState) -> bool:
    """Imtihonni boshlash mumkinmi (o'tganidan keyin qayta topshirishga ham ruxsat)."""
    return state in (ExamState.available, ExamState.passed)


def bank_is_ready(bank_size: int, draw_count: int) -> bool:
    """Bankda imtihon uchun yetarli savol bormi (100 ta tushishi kerak)."""
    return draw_count > 0 and bank_size >= draw_count


def correct_needed(draw_count: int, pass_threshold: int) -> int:
    """Necha savolni to'g'ri yechish kerakligi (UI'da "100 tadan 60 tasi" uchun).

    Savollar teng ballda bo'lganda foiz chegarasi shuncha to'g'ri javobga teng keladi.
    """
    if draw_count <= 0:
        return 0
    exact = draw_count * pass_threshold / 100
    needed = int(exact)
    if needed < exact:  # kasr qism bo'lsa yuqoriga yaxlitlaymiz
        needed += 1
    return min(needed, draw_count)
