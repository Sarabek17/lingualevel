"""Media fayl metama'lumoti. Fayllar diskda, yo'l DB'da."""

from __future__ import annotations

import enum
import uuid

from sqlalchemy import BigInteger, Enum, ForeignKey, String
from sqlalchemy.orm import Mapped, mapped_column

from app.core.db import Base, TimestampMixin, UUIDMixin


class MediaKind(str, enum.Enum):
    audio = "audio"
    video = "video"
    pdf = "pdf"
    image = "image"


class MediaFile(UUIDMixin, TimestampMixin, Base):
    __tablename__ = "media_files"

    kind: Mapped[MediaKind] = mapped_column(Enum(MediaKind, name="media_kind"))
    # Diskdagi nom (UUID asosida — original nomga ishonilmaydi)
    storage_name: Mapped[str] = mapped_column(String(255), nullable=False)
    original_name: Mapped[str] = mapped_column(String(255), nullable=False)
    content_type: Mapped[str] = mapped_column(String(128), nullable=False)
    size_bytes: Mapped[int] = mapped_column(BigInteger, default=0)
    uploaded_by: Mapped[uuid.UUID | None] = mapped_column(
        ForeignKey("users.id", ondelete="SET NULL"), nullable=True
    )
