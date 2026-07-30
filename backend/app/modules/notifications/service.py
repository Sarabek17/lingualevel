"""Notification service — yaratish, ro'yxat, o'qilgan deb belgilash."""

from __future__ import annotations

import uuid
from datetime import date, datetime, time

from sqlalchemy import func, select, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.core.pagination import PageParams
from app.modules.notifications.models import Notification, NotificationType
from app.modules.users.models import User, UserRole


class NotificationService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    # ── Yaratish ──
    async def create(
        self,
        user_id: uuid.UUID,
        type_: NotificationType,
        title: str,
        body: str = "",
        icon: str = "🔔",
        link: str | None = None,
    ) -> Notification:
        n = Notification(
            user_id=user_id, type=type_, title=title, body=body, icon=icon, link=link
        )
        self.db.add(n)
        await self.db.flush()
        return n

    async def create_for_all_students(
        self,
        type_: NotificationType,
        title: str,
        body: str = "",
        icon: str = "🔔",
        link: str | None = None,
    ) -> int:
        """Barcha faol kursantlarga bitta xabar (masalan, yangi kurs)."""
        ids = await self.db.scalars(
            select(User.id).where(
                User.role == UserRole.student,
                User.is_active.is_(True),
                User.deleted_at.is_(None),
            )
        )
        count = 0
        for uid in ids:
            self.db.add(
                Notification(
                    user_id=uid, type=type_, title=title, body=body, icon=icon, link=link
                )
            )
            count += 1
        await self.db.flush()
        return count

    # ── O'qish ──
    async def list_page(
        self, user: User, params: PageParams
    ) -> tuple[list[Notification], int]:
        base = select(Notification).where(Notification.user_id == user.id)
        total = await self.db.scalar(
            select(func.count()).select_from(base.subquery())
        )
        rows = await self.db.scalars(
            base.order_by(Notification.created_at.desc())
            .offset(params.offset)
            .limit(params.limit)
        )
        return list(rows), int(total or 0)

    async def unread_count(self, user: User) -> int:
        count = await self.db.scalar(
            select(func.count())
            .select_from(Notification)
            .where(Notification.user_id == user.id, Notification.is_read.is_(False))
        )
        return int(count or 0)

    async def mark_read(self, user: User, notification_id: uuid.UUID) -> Notification:
        n = await self.db.get(Notification, notification_id)
        if n is None or n.user_id != user.id:
            raise NotFoundError("Bildirishnoma topilmadi")
        n.is_read = True
        await self.db.flush()
        return n

    async def mark_all_read(self, user: User) -> int:
        result = await self.db.execute(
            update(Notification)
            .where(Notification.user_id == user.id, Notification.is_read.is_(False))
            .values(is_read=True)
        )
        await self.db.flush()
        return int(result.rowcount or 0)

    # ── Beat dedup: bugun shu turdagi xabar yuborilganmi? ──
    async def sent_today(
        self, user_id: uuid.UUID, type_: NotificationType, today: date
    ) -> bool:
        midnight = datetime.combine(today, time.min).astimezone()
        count = await self.db.scalar(
            select(func.count())
            .select_from(Notification)
            .where(
                Notification.user_id == user_id,
                Notification.type == type_,
                Notification.created_at >= midnight,
            )
        )
        return bool(count)
