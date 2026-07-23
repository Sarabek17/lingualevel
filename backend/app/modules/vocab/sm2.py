"""SM-2 spaced repetition algoritmi — SOF FUNKSIYA (unit-test qilinadi).

quality: 0-5 (0 = umuman eslamadi, 5 = mukammal). SuperMemo-2 klassik formulasi.
"""

from __future__ import annotations

from dataclasses import dataclass

MIN_EASE = 1.3
DEFAULT_EASE = 2.5


@dataclass(frozen=True)
class SRSCard:
    repetitions: int
    ease_factor: float
    interval_days: int


def review(card: SRSCard, quality: int) -> SRSCard:
    quality = max(0, min(5, quality))

    if quality < 3:
        repetitions = 0
        interval = 1
    else:
        if card.repetitions == 0:
            interval = 1
        elif card.repetitions == 1:
            interval = 6
        else:
            interval = round(card.interval_days * card.ease_factor)
        repetitions = card.repetitions + 1

    ease = card.ease_factor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02))
    ease = max(MIN_EASE, ease)

    return SRSCard(repetitions=repetitions, ease_factor=round(ease, 3), interval_days=interval)
