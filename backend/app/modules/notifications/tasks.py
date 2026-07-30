"""Celery beat tasklari — kunlik eslatma va streak ogohlantirishi.

Idempotent: har foydalanuvchiga kuniga bittadan (sent_today tekshiradi).
Jadval worker.py `beat_schedule`da.
"""

from __future__ import annotations

import asyncio
from datetime import date

import structlog
from sqlalchemy import select

from app.core.db import session_scope
from app.modules.notifications.models import NotificationType
from app.modules.notifications.reminders import pick_reminder, pick_streak_warning
from app.modules.notifications.service import NotificationService
from app.modules.users.models import User, UserRole
from app.worker import celery_app

log = structlog.get_logger(__name__)


@celery_app.task(name="app.modules.notifications.tasks.send_daily_reminders")
def send_daily_reminders() -> None:
    asyncio.run(_send_daily_reminders())


async def _send_daily_reminders() -> None:
    today = date.today()
    title, body, icon = pick_reminder(today.toordinal())
    sent = 0
    async with session_scope() as db:
        svc = NotificationService(db)
        users = await db.scalars(
            select(User).where(
                User.role == UserRole.student,
                User.is_active.is_(True),
                User.deleted_at.is_(None),
            )
        )
        for user in users:
            if user.last_active_date == today:
                continue  # bugun allaqachon shug'ullangan
            if await svc.sent_today(user.id, NotificationType.reminder, today):
                continue
            await svc.create(
                user.id, NotificationType.reminder, title, body, icon=icon, link="/"
            )
            sent += 1
    log.info("daily_reminders_sent", count=sent)


@celery_app.task(name="app.modules.notifications.tasks.send_streak_warnings")
def send_streak_warnings() -> None:
    asyncio.run(_send_streak_warnings())


async def _send_streak_warnings() -> None:
    today = date.today()
    sent = 0
    async with session_scope() as db:
        svc = NotificationService(db)
        users = await db.scalars(
            select(User).where(
                User.role == UserRole.student,
                User.is_active.is_(True),
                User.deleted_at.is_(None),
                User.streak_days > 0,
            )
        )
        for user in users:
            if user.last_active_date == today:
                continue  # bugun faol — streak xavfda emas
            if await svc.sent_today(user.id, NotificationType.streak, today):
                continue
            title, body = pick_streak_warning(today.toordinal(), user.streak_days)
            await svc.create(
                user.id, NotificationType.streak, title, body, icon="🔥", link="/"
            )
            sent += 1
    log.info("streak_warnings_sent", count=sent)
