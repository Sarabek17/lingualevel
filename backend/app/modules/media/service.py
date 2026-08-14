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
    "audio/mp4": MediaKind.audio,
    "audio/x-m4a": MediaKind.audio,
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


# WebM/Ogg/MP4 konteynerlari ham audio, ham videoni saqlaydi va libmagic
# ikkalasini bir xil ataydi. Brauzer MediaRecorder'i speaking javobini audio-only
# WebM qilib yozadi — u "video/webm" deb tanilsa kursantning javobi rad etiladi
# (kursantga faqat audio ruxsat). Shuning uchun trek kodeki bo'yicha aniqlashtiramiz.
_WEBM_VIDEO_CODECS = (b"V_VP8", b"V_VP9", b"V_AV01", b"V_MPEG")
_WEBM_AUDIO_CODECS = (b"A_OPUS", b"A_VORBIS", b"A_AAC", b"A_MPEG")


def _refine_container_mime(head: bytes, detected: str) -> str:
    """Konteyner ichida video trek bo'lmasa — audio deb belgilaymiz."""
    if detected in ("video/webm", "audio/webm"):
        if any(codec in head for codec in _WEBM_VIDEO_CODECS):
            return "video/webm"
        if any(codec in head for codec in _WEBM_AUDIO_CODECS):
            return "audio/webm"
    elif detected in ("application/ogg", "audio/ogg", "video/ogg"):
        if b"OpusHead" in head or b"vorbis" in head or b"Speex" in head:
            return "audio/ogg"
    elif detected in ("video/mp4", "audio/mp4", "audio/x-m4a", "application/mp4"):
        # MP4 moov ichidagi handler turi: 'vide' — video treki, 'soun' — audio
        if b"vide" in head:
            return "video/mp4"
        if b"soun" in head:
            return "audio/mp4"
    return detected


def _base_mime(value: str | None) -> str:
    """Parametrlarni tashlaydi: "audio/webm;codecs=opus" -> "audio/webm"."""
    return (value or "").split(";")[0].strip().lower()


def _sniff_mime(head: bytes, fallback: str) -> str:
    fallback = _base_mime(fallback)
    try:
        import magic

        detected = _base_mime(magic.from_buffer(head, mime=True))
    except Exception:
        detected = fallback
    if detected in ("application/octet-stream", "text/plain", ""):
        detected = _signature_mime(head) or fallback
    return _refine_container_mime(head, detected)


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
