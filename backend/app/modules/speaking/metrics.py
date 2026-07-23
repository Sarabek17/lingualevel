"""Nutq metrikalari — SOF FUNKSIYALAR (unit-test qilinadi).

Read-aloud aniqligi asl matn bilan transkriptni solishtiradi (difflib).
"""

from __future__ import annotations

import re
from difflib import SequenceMatcher


def _tokens(text: str) -> list[str]:
    return re.findall(r"[a-zA-Z']+", text.lower())


def words_per_minute(word_count: int, duration_seconds: float) -> float:
    if duration_seconds <= 0:
        return 0.0
    return round(word_count / (duration_seconds / 60.0), 1)


def read_aloud_accuracy(reference_text: str, transcript: str) -> tuple[float, list[str]]:
    """Asl matnga nisbatan to'g'ri o'qilgan so'zlar ulushi (%) va xato so'zlar ro'yxati."""
    ref = _tokens(reference_text)
    hyp = _tokens(transcript)
    if not ref:
        return 0.0, []

    matcher = SequenceMatcher(a=ref, b=hyp, autojunk=False)
    matched = sum(block.size for block in matcher.get_matching_blocks())
    accuracy = round(100.0 * matched / len(ref), 1)

    mispronounced: list[str] = []
    for tag, i1, i2, _j1, _j2 in matcher.get_opcodes():
        if tag in ("replace", "delete"):
            mispronounced.extend(ref[i1:i2])
    return accuracy, mispronounced[:30]


def fluency_score(wpm: float, duration_seconds: float, filler_ratio: float = 0.0) -> int:
    """Oddiy heuristika: 110-160 wpm ideal; juda sekin/tez jarima; qisqa javob jarima."""
    if duration_seconds < 3:
        return 0
    if wpm <= 0:
        return 0
    if 110 <= wpm <= 160:
        base = 100.0
    elif wpm < 110:
        base = 100.0 * (wpm / 110.0)
    else:  # > 160
        base = max(50.0, 100.0 - (wpm - 160) * 0.5)
    base *= 1.0 - min(filler_ratio, 0.3)
    return int(max(0, min(100, round(base))))
