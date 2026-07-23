"""Server vaqti bilan ishlashning yagona nuqtasi (streak/SRS uchun).

Testlarda soatni almashtirib, deterministik natija olamiz.
Internetsiz LAN'da server soatining to'g'riligi muhim (LOYIHA_REJASI 11.6).
"""

from __future__ import annotations

from datetime import UTC, date, datetime
from typing import Protocol


class Clock(Protocol):
    def now(self) -> datetime: ...
    def today(self) -> date: ...


class SystemClock:
    def now(self) -> datetime:
        return datetime.now(UTC)

    def today(self) -> date:
        return datetime.now(UTC).date()


class FixedClock:
    """Testlar uchun."""

    def __init__(self, moment: datetime) -> None:
        self._moment = moment

    def now(self) -> datetime:
        return self._moment

    def today(self) -> date:
        return self._moment.date()


system_clock = SystemClock()
