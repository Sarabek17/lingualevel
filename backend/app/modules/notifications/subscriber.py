"""Domen hodisalarini tinglab bildirishnoma yaratadi.

`path`/`writing`/`speaking`/`content` modullari bu modulni bilmaydi —
faqat hodisa e'lon qilinadi, shu yer tinglaydi (analytics subscriber uslubi).
"""

from __future__ import annotations

from app.core.db import session_scope
from app.core.events import (
    ActivityCompleted,
    CoursePublished,
    DomainEvent,
    SubmissionReviewed,
    bus,
)
from app.modules.notifications.models import NotificationType
from app.modules.notifications.service import NotificationService

# Shu bosqichlarга yetganda streak bildirishnomasi chiqadi
STREAK_MILESTONES = {3, 7, 14, 30, 50, 100}


async def _on_activity_completed(event: DomainEvent) -> None:
    if not isinstance(event, ActivityCompleted):
        return
    ctx = event.context

    if event.activity_type == "level_exam":
        await _notify_level_exam(event, ctx)
        return

    if not ctx.get("lesson_completed"):
        return

    async with session_scope() as db:
        svc = NotificationService(db)

        for badge_title in ctx.get("new_badges") or []:
            await svc.create(
                event.user_id,
                NotificationType.badge,
                "Yangi nishon qo'lga kiritildi!",
                f"«{badge_title}» — tabriklaymiz, to'plamingiz boyimoqda.",
                icon="🏅",
                link="/profile",
            )

        if ctx.get("unlocked_lesson_id"):
            await svc.create(
                event.user_id,
                NotificationType.unlock,
                "Yangi dars ochildi!",
                f"«{ctx.get('lesson_title', '')}» darsini tugatdingiz — yo'l davom etadi.",
                icon="🔓",
                link=f"/lesson/{ctx['unlocked_lesson_id']}",
            )

        streak = int(ctx.get("streak_days") or 0)
        if streak in STREAK_MILESTONES:
            already = await svc.sent_today(
                event.user_id, NotificationType.streak, event.occurred_at.date()
            )
            if not already:
                await svc.create(
                    event.user_id,
                    NotificationType.streak,
                    f"{streak} kunlik seriya!",
                    "Olov kuchaymoqda — har kuni davom eting, natija o'zi keladi.",
                    icon="🔥",
                )


async def _notify_level_exam(event: ActivityCompleted, ctx: dict[str, object]) -> None:
    """Daraja imtihoni natijasi — o'tsa tabrik + keyingi daraja, yiqilsa dalda."""
    level = str(ctx.get("level") or "")
    correct = ctx.get("correct_count")
    total = ctx.get("question_count")
    score_text = f"{correct}/{total} to'g'ri javob" if total else f"{event.score_percent}%"

    async with session_scope() as db:
        svc = NotificationService(db)
        if event.passed:
            unlocked = ctx.get("unlocked_level")
            body = f"{level} daraja imtihonini topshirdingiz — {score_text}."
            if unlocked:
                body += f" {unlocked} darajasi ochildi!"
            await svc.create(
                event.user_id,
                NotificationType.unlock,
                "Daraja imtihonidan o'tdingiz! 🎉",
                body,
                icon="🏆",
                link="/courses",
            )
        else:
            await svc.create(
                event.user_id,
                NotificationType.system,
                f"{level} daraja imtihoni topshirilmadi",
                f"Natija: {score_text}. Darslarni takrorlab, qayta urinib ko'ring — "
                "hammasi qo'lingizdan keladi.",
                icon="💪",
                link="/courses",
            )


async def _on_submission_reviewed(event: DomainEvent) -> None:
    if not isinstance(event, SubmissionReviewed):
        return
    kind_uz = "Insho" if event.kind == "writing" else "Og'zaki topshiriq"
    icon = "✍️" if event.kind == "writing" else "🎙️"
    body = f"O'qituvchi bahosi: {event.final_score}/100."
    if event.teacher_comment:
        body += f" Izoh: {event.teacher_comment[:140]}"
    async with session_scope() as db:
        await NotificationService(db).create(
            event.user_id,
            NotificationType.review,
            f"{kind_uz} baholandi!",
            body,
            icon=icon,
            link=f"/lesson/{event.lesson_id}" if event.lesson_id else None,
        )


async def _on_course_published(event: DomainEvent) -> None:
    if not isinstance(event, CoursePublished):
        return
    async with session_scope() as db:
        await NotificationService(db).create_for_all_students(
            NotificationType.course,
            "Yangi kurs ochildi!",
            f"«{event.title}» kursi endi mavjud — birinchilardan bo'lib boshlang!",
            icon="🚀",
            link="/courses",
        )


def register_notification_subscribers() -> None:
    bus.subscribe(ActivityCompleted, _on_activity_completed)
    bus.subscribe(SubmissionReviewed, _on_submission_reviewed)
    bus.subscribe(CoursePublished, _on_course_published)
