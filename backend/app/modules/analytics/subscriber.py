"""ActivityCompleted hodisasini tinglab, faoliyat jurnaliga yozadi.

`testing`/`path` modullari analitikaning mavjudligini bilmaydi — faqat hodisa e'lon
qilinadi, shu yer tinglaydi (ARXITEKTURA 5-bo'lim).
"""

from __future__ import annotations

from app.core.db import session_scope
from app.core.events import ActivityCompleted, DomainEvent, bus
from app.modules.analytics.models import ActivityLog


async def _on_activity_completed(event: DomainEvent) -> None:
    if not isinstance(event, ActivityCompleted):
        return
    async with session_scope() as db:
        db.add(
            ActivityLog(
                user_id=event.user_id,
                lesson_id=event.lesson_id,
                activity_type=event.activity_type,
                score_percent=event.score_percent,
                passed=event.passed,
                occurred_at=event.occurred_at,
                context=dict(event.context),
            )
        )


def register_analytics_subscribers() -> None:
    bus.subscribe(ActivityCompleted, _on_activity_completed)
