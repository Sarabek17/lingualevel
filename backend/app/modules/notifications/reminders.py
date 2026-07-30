"""Eslatma matnlari — sof funksiyalar (unit-test bilan).

Har kuni boshqa matn chiqadi (kun tartib raqami bo'yicha rotatsiya) —
takroriy quruq eslatma o'rniga jonli, turtki beruvchi xabarlar.
"""

from __future__ import annotations

# (sarlavha, matn, ikonka)
REMINDER_MESSAGES: list[tuple[str, str, str]] = [
    (
        "Bugungi darsingiz kutmoqda!",
        "5 daqiqa ham kifoya — kichik qadam katta natija keltiradi. Keling, davom etamiz!",
        "📚",
    ),
    (
        "Ingliz tili sizni sog'indi",
        "Kecha o'rgangan so'zlaringiz unutilmasin — bugun bir mashq bilan mustahkamlang!",
        "👋",
    ),
    (
        "Bir dars — bir g'alaba",
        "Bugun atigi bitta darsni tugatsangiz, maqsadingizga yana bir qadam yaqinlashasiz.",
        "🎯",
    ),
    (
        "XP sizni kutyapti!",
        "Bugun hali XP yig'madingiz. Tez bir o'yin o'ynab, jadvalda ko'tariling!",
        "⚡",
    ),
    (
        "Eng zo'r vaqt — hozir",
        "Tadqiqotlar aytadi: har kuni ozgina mashq — muvaffaqiyat kaliti. Boshladikmi?",
        "🚀",
    ),
    (
        "So'zlar sizni chaqirmoqda",
        "Lug'atingizda takrorlash kerak bo'lgan so'zlar bor. 3 daqiqada ko'rib chiqing!",
        "🧠",
    ),
    (
        "Bugun o'zingizni sinang",
        "Yangi o'yinli mashqlar qo'shildi — bilimingizni qiziqarli usulda tekshiring!",
        "🎮",
    ),
]

STREAK_WARNINGS: list[tuple[str, str]] = [
    (
        "{n} kunlik seriyangiz xavf ostida!",
        "Bugun dars qilmasangiz, olov o'chadi. 5 daqiqa yetadi!",
    ),
    ("Olovni o'chirmang! 🔥", "{n} kun ketma-ket o'qidingiz — bugun ham davom eting!"),
    ("Seriya sindirilmasin!", "{n} kunlik mehnatingiz bir kunda yo'qolmasin. Tezda bitta mashq!"),
]


def pick_reminder(day_ordinal: int) -> tuple[str, str, str]:
    """Kun tartib raqamiga ko'ra eslatma tanlaydi (har kuni boshqa)."""
    return REMINDER_MESSAGES[day_ordinal % len(REMINDER_MESSAGES)]


def pick_streak_warning(day_ordinal: int, streak_days: int) -> tuple[str, str]:
    """Streak ogohlantirishi — {n} o'rniga kun soni qo'yiladi."""
    title, body = STREAK_WARNINGS[day_ordinal % len(STREAK_WARNINGS)]
    return title.format(n=streak_days), body.format(n=streak_days)
