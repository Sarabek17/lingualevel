"""Oflayn baholash qoidalari — LLM bo'lmaganda ishlaydigan SOF funksiyalar.

Til modeli yuklanmagan (yoki javob bermagan) holatda ham kursant writing/speaking
javobiga mazmunli baho va izoh olishi kerak. Bu yerdagi qoidalar deterministik:
bir xil matn — har doim bir xil natija.

Natija LLM qaytaradigan JSON bilan bir xil shaklda — `tasks.py` ikkalasini
farqlamasdan ishlatadi.
"""

from __future__ import annotations

import re

# Gaplarni bog'lovchi so'zlar — matn izchilligining oddiy ko'rsatkichi
_LINKERS = frozenset(
    {
        "and", "but", "because", "so", "however", "then", "also", "although",
        "therefore", "while", "when", "after", "before", "first", "finally",
        "next", "besides", "moreover", "since", "though",
    }
)

_WORD_RE = re.compile(r"[A-Za-z][A-Za-z']*")
_SENT_RE = re.compile(r"[.!?]+")


def words_of(text: str) -> list[str]:
    return [w.lower() for w in _WORD_RE.findall(text or "")]


def sentence_count(text: str) -> int:
    return len([s for s in _SENT_RE.split(text or "") if s.strip()])


# ── Writing rubrikasi (har biri 0-25) ──


def score_task_achievement(word_count: int, target: int = 60) -> int:
    """Javob hajmi topshiriq talabiga qanchalik mos."""
    if word_count <= 0:
        return 0
    return round(25 * min(1.0, word_count / target) ** 0.7)


def score_coherence(sentences: int, linkers: int) -> int:
    """Gaplarga bo'linish va bog'lovchilardan foydalanish."""
    if sentences <= 0:
        return 0
    return min(25, min(15, sentences * 4) + min(10, linkers * 3))


def score_grammar(word_count: int, issue_count: int) -> int:
    """Har 20 so'zga to'g'ri keladigan xato soniga qarab."""
    if word_count <= 0:
        return 0
    rate = issue_count / max(1.0, word_count / 20)
    return max(0, min(25, round(25 - 6 * rate)))


def score_vocabulary(words: list[str]) -> int:
    """So'z xilma-xilligi (takrorlanmasligi) va uzun so'zlar ulushi."""
    if not words:
        return 0
    variety = len(set(words)) / len(words)
    long_share = sum(1 for w in words if len(w) >= 7) / len(words)
    return min(25, round(25 * (0.7 * variety + 0.3 * min(1.0, long_share * 4))))


def _band(score: int, max_score: int) -> str:
    share = score / max_score if max_score else 0
    if share >= 0.85:
        return "a'lo"
    if share >= 0.65:
        return "yaxshi"
    if share >= 0.4:
        return "o'rtacha"
    return "past"


def heuristic_writing(text: str, task_prompt: str, issue_count: int) -> dict:
    """Yozma ishga oflayn baho — LLM javobi bilan bir xil shaklda."""
    words = words_of(text)
    wc = len(words)
    sc = sentence_count(text)
    linkers = sum(1 for w in words if w in _LINKERS)

    task = score_task_achievement(wc)
    coherence = score_coherence(sc, linkers)
    grammar = score_grammar(wc, issue_count)
    vocabulary = score_vocabulary(words)
    overall = task + coherence + grammar + vocabulary  # 4 x 25 = 100

    rubric = [
        {
            "criterion": "Task Achievement",
            "score": task,
            "max_score": 25,
            "comment": f"Javob hajmi {wc} so'z — {_band(task, 25)}.",
        },
        {
            "criterion": "Coherence & Cohesion",
            "score": coherence,
            "max_score": 25,
            "comment": f"{sc} ta gap, {linkers} ta bog'lovchi — {_band(coherence, 25)}.",
        },
        {
            "criterion": "Grammar",
            "score": grammar,
            "max_score": 25,
            "comment": (
                "Grammatik xato topilmadi."
                if issue_count == 0
                else f"{issue_count} ta grammatik/imlo xatosi topildi."
            ),
        },
        {
            "criterion": "Vocabulary",
            "score": vocabulary,
            "max_score": 25,
            "comment": f"So'z boyligi xilma-xilligi — {_band(vocabulary, 25)}.",
        },
    ]

    strengths: list[str] = []
    improvements: list[str] = []
    if task >= 18:
        strengths.append("Javob hajmi topshiriq uchun yetarli.")
    else:
        improvements.append("Fikringizni kengaytiring — kamida 60 ta so'z yozishga harakat qiling.")
    if coherence >= 18:
        strengths.append("Matn gaplarga aniq bo'lingan va bog'lovchilar ishlatilgan.")
    else:
        improvements.append(
            "Gaplarni 'because', 'however', 'then' kabi bog'lovchilar bilan ulang."
        )
    if grammar >= 20:
        strengths.append("Grammatika deyarli xatosiz.")
    else:
        improvements.append("Topilgan grammatik xatolarni ko'rib chiqing va qayta yozing.")
    if vocabulary >= 18:
        strengths.append("So'z boyligi xilma-xil.")
    else:
        improvements.append("Bir xil so'zlarni takrorlamang — sinonimlardan foydalaning.")

    summary = (
        f"Javob {wc} ta so'z va {sc} ta gapdan iborat. "
        + (
            "Grammatik tekshiruvda xato topilmadi. "
            if issue_count == 0
            else f"Grammatik tekshiruvda {issue_count} ta xato topildi. "
        )
        + f"Umumiy daraja — {_band(overall, 100)} ({overall}/100)."
    )

    return {
        "overall_score": overall,
        "rubric": rubric,
        "summary": summary,
        "strengths": strengths,
        "improvements": improvements,
    }


# ── Speaking ──


def heuristic_speaking(
    transcript: str,
    *,
    wpm: float,
    duration: float,
    accuracy: int | None,
) -> dict:
    """Og'zaki javobga oflayn baho (nutq metrikalari `speaking.metrics` da hisoblanadi)."""
    wc = len(words_of(transcript))
    content = round(100 * min(1.0, wc / 40) ** 0.7) if wc else 0
    overall = content if accuracy is None else round(0.5 * content + 0.5 * accuracy)

    parts = [f"Javob {duration:.0f} soniya davom etdi, tezlik {wpm:.0f} so'z/daqiqa."]
    if accuracy is not None:
        parts.append(f"Namunaviy matnga mos kelishi — {accuracy}%.")
    if wc == 0:
        parts.append("Nutq aniqlanmadi — mikrofonni tekshirib qayta urinib ko'ring.")
    elif wc < 15:
        parts.append("Javob juda qisqa — fikringizni to'liqroq bayon qiling.")
    elif wpm < 60:
        parts.append("Sekin gapirilgan — ravonlikni oshirish uchun mashq qiling.")
    else:
        parts.append("Nutq ravonligi yaxshi darajada.")

    return {
        "fluency_score": min(100, round(wpm / 1.2)) if wpm else 0,
        "overall_score": max(0, min(100, overall)),
        "summary": " ".join(parts),
    }
