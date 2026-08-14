"""Sodda in-process domen hodisalari (pub/sub).

Modullararo bog'lanishni yechadi: `testing` moduli test tugaganini e'lon qiladi,
`path` va `analytics` modullari tinglaydi — lekin `testing` ularni bilmaydi.
Kafka-namo narsalar YO'Q; bu ~1 sinf, sinxron dispatcher.
"""

from __future__ import annotations

import inspect
import uuid
from collections import defaultdict
from collections.abc import Awaitable, Callable
from dataclasses import dataclass, field
from datetime import datetime

import structlog

log = structlog.get_logger(__name__)


class DomainEvent:
    """Barcha hodisalar asosi."""


@dataclass(frozen=True)
class ActivityCompleted(DomainEvent):
    """Kursant biror faoliyatni (dars mashqi, test) tugatdi.

    `lesson_id` darsga bog'lanmagan faoliyatlarda (daraja imtihoni) None bo'ladi.
    """

    user_id: uuid.UUID
    lesson_id: uuid.UUID | None
    activity_type: str  # "lesson_exercise" | "checkpoint" | "vocab" | "level_exam" | ...
    score_percent: int
    passed: bool
    occurred_at: datetime
    context: dict[str, object] = field(default_factory=dict)


@dataclass(frozen=True)
class SubmissionReviewed(DomainEvent):
    """O'qituvchi writing/speaking topshiriqni tasdiqladi — kursantga xabar."""

    user_id: uuid.UUID
    kind: str  # "writing" | "speaking"
    final_score: int
    lesson_id: uuid.UUID | None
    teacher_comment: str = ""


@dataclass(frozen=True)
class CoursePublished(DomainEvent):
    """Yangi kurs e'lon qilindi — barcha kursantlarga xabar."""

    course_id: uuid.UUID
    title: str


Handler = Callable[[DomainEvent], Awaitable[None] | None]


class EventBus:
    def __init__(self) -> None:
        self._handlers: dict[type[DomainEvent], list[Handler]] = defaultdict(list)

    def subscribe(self, event_type: type[DomainEvent], handler: Handler) -> None:
        self._handlers[event_type].append(handler)

    async def publish(self, event: DomainEvent) -> None:
        for handler in self._handlers[type(event)]:
            try:
                result = handler(event)
                if inspect.isawaitable(result):
                    await result
            except Exception:  # bitta tinglovchi yiqilsa qolganlari ishlashda davom etadi
                log.exception("event_handler_failed", event=type(event).__name__)


bus = EventBus()
