"""Media service — yuklash, validatsiya (magic bytes), saqlash, o'qish."""

from __future__ import annotations

import uuid
from pathlib import Path

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import settings
from app.core.exceptions import NotFoundError, ValidationError
from app.modules.media.models import MediaFile, MediaKind

# MIME → (kind, ruxsat etilgan kengaytmalar). Magic bytes bilan tekshiriladi.
_ALLOWED: dict[str, MediaKind] = {
    "audio/mpeg": MediaKind.audio,
    "audio/wav": MediaKind.audio,
    "audio/x-wav": MediaKind.audio,
    "audio/ogg": MediaKind.audio,
    "audio/webm": MediaKind.audio,
    "video/mp4": MediaKind.video,
    "video/webm": MediaKind.video,
    "application/pdf": MediaKind.pdf,
    "image/png": MediaKind.image,
    "image/jpeg": MediaKind.image,
    "image/webp": MediaKind.image,
}


# libmagic MPEG kadr sinxronini topishi uchun ID3 tegidan (muqova rasmi bilan
# bir necha o'n KB bo'lishi mumkin) oshib ketadigan buferga muhtoj.
_SNIFF_BYTES = 256 * 1024


def _signature_mime(head: bytes) -> str | None:
    """Magic bayt imzosi bo'yicha tur — libmagic 'octet-stream' degan holatlar uchun."""
    if head[:3] == b"ID3" or (len(head) > 1 and head[0] == 0xFF and head[1] & 0xE0 == 0xE0):
        return "audio/mpeg"
    if head[:4] == b"RIFF" and head[8:12] == b"WAVE":
        return "audio/wav"
    if head[:4] == b"OggS":
        return "audio/ogg"
    if head[:4] == b"\x1aE\xdf\xa3":  # Matroska/WebM
        return "video/webm"
    if head[:4] == b"RIFF" and head[8:12] == b"WEBP":
        return "image/webp"
    if head[4:8] == b"ftyp":
        return "video/mp4"
    if head[:8] == b"\x89PNG\r\n\x1a\n":
        return "image/png"
    if head[:3] == b"\xff\xd8\xff":
        return "image/jpeg"
    return None


def _sniff_mime(head: bytes, fallback: str) -> str:
    try:
        import magic

        detected = magic.from_buffer(head, mime=True)
    except Exception:
        detected = fallback
    if detected in ("application/octet-stream", "text/plain", "", None):
        return _signature_mime(head) or fallback
    return detected


class MediaService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.root = Path(settings.media_root)

    async def save_upload(
        self,
        *,
        data: bytes,
        original_name: str,
        declared_content_type: str,
        uploaded_by: uuid.UUID | None,
        allowed_kinds: set[MediaKind] | None = None,
    ) -> MediaFile:
        if len(data) > settings.max_upload_bytes:
            raise ValidationError(
                "Fayl juda katta", details={"max_mb": settings.max_upload_mb}
            )

        content_type = _sniff_mime(data[:_SNIFF_BYTES], declared_content_type)
        kind = _ALLOWED.get(content_type)
        if kind is None:
            raise ValidationError(
                "Ruxsat etilmagan fayl turi", details={"content_type": content_type}
            )
        # Kursant faqat audio yuklaydi (speaking uchun); staff — hamma turni
        if allowed_kinds is not None and kind not in allowed_kinds:
            raise ValidationError(
                "Bu fayl turini yuklashga ruxsat yo'q", details={"kind": kind.value}
            )

        file_id = uuid.uuid4()
        ext = Path(original_name).suffix.lower()[:10]
        storage_name = f"{file_id}{ext}"
        target_dir = self.root / kind.value
        target_dir.mkdir(parents=True, exist_ok=True)
        (target_dir / storage_name).write_bytes(data)

        media = MediaFile(
            id=file_id,
            kind=kind,
            storage_name=storage_name,
            original_name=original_name,
            content_type=content_type,
            size_bytes=len(data),
            uploaded_by=uploaded_by,
        )
        self.db.add(media)
        await self.db.flush()
        return media

    async def get(self, media_id: uuid.UUID) -> MediaFile:
        media = await self.db.scalar(select(MediaFile).where(MediaFile.id == media_id))
        if media is None:
            raise NotFoundError("Media topilmadi")
        return media

    def disk_path(self, media: MediaFile) -> Path:
        return self.root / media.kind.value / media.storage_name

    def internal_uri(self, media: MediaFile) -> str:
        """Nginx X-Accel-Redirect uchun ichki yo'l."""
        return f"/_protected_media/{media.kind.value}/{media.storage_name}"
