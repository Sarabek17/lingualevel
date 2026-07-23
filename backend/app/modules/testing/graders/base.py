"""Grader protokoli va natija tuzilmasi.

Graderlar SOF FUNKSIYALAR: ORM/DB bilmaydi, faqat dict oladi va Score qaytaradi.
Shu sabab 100% unit-test bilan qoplanadi.
"""

from __future__ import annotations

from dataclasses import dataclass
from typing import Protocol


@dataclass(frozen=True)
class Score:
    awarded: float
    maximum: float
    is_correct: bool
    detail: dict | None = None

    @property
    def ratio(self) -> float:
        return self.awarded / self.maximum if self.maximum else 0.0


class Grader(Protocol):
    def grade(self, payload: dict, response: dict, max_points: int) -> Score: ...


def _clamp(value: float, low: float, high: float) -> float:
    return max(low, min(high, value))
