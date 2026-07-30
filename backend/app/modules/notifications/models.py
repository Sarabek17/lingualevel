"""Bildirishnomalar — kursantga in-app xabarlar (eslatma, nishon, tasdiq...).

Yetkazish modeli: polling (frontend qo'ng'iroqcha har daqiqa unread-count so'raydi).
Offline LAN muhitida push infratuzilmasi yo'q — polling yetarli va sodda.
"""

from __future__ import annotations

import enum
import uuid

from sqlalchemy import Boolean, Enum, ForeignKey, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, TimestampMixin, UUIDMixin


class NotificationType(str, enum.Enum):  # noqa: UP042 — loyihadagi barcha enumlar shu uslubda
    reminder = "reminder"  # kunlik "dars qilmadingiz" eslatmasi
    streak = "streak"  # streak xavf ostida / muhim bosqich
    badge = "badge"  # yangi nishon
    unlock = "unlock"  # yangi dars ochildi
    review = "review"  # o'qituvchi writing/speaking'ni baholadi
    course = "course"  # yangi kurs e'lon qilindi
    system = "system"  # boshqa xabarlar


class Notification(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "notifications"

    user_id: Mapped[uuid.UUID] = mapped_column(
        ForeignKey("users.id", ondelete="CASCADE"), index=True, nullable=False
    )
    type: Mapped[NotificationType] = mapped_column(
        Enum(NotificationType, name="notification_type"), nullable=False
    )
    title: Mapped[str] = mapped_column(String(200), nullable=False)
    body: Mapped[str] = mapped_column(Text, default="", nullable=False)
    icon: Mapped[str] = mapped_column(String(16), default="🔔", nullable=False)
    # Frontend routega havola: /lesson/<id>, /courses ...
    link: Mapped[str | None] = mapped_column(String(300), nullable=True)
    is_read: Mapped[bool] = mapped_column(Boolean, default=False, index=True, nullable=False)
