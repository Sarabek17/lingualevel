"""Media HTTP endpoints — yuklash (staff) va berish (autentifikatsiya bilan).

Prod'da fayl Nginx orqali (X-Accel-Redirect) uzatiladi; dev'da to'g'ridan-to'g'ri.
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, File, UploadFile
from fastapi.responses import FileResponse, Response

from app.core.config import settings
from app.core.deps import CurrentUser, DbSession
from app.modules.media.models import MediaKind
from app.modules.media.schemas import MediaOut
from app.modules.media.service import MediaService
from app.modules.users.models import UserRole

router = APIRouter(prefix="/media", tags=["media"])


@router.post("", response_model=MediaOut)
async def upload(user: CurrentUser, db: DbSession, file: UploadFile = File(...)) -> MediaOut:
    # Staff hamma turni yuklaydi; kursant faqat audio (speaking javoblari uchun)
    allowed = (
        None
        if user.role in (UserRole.admin, UserRole.teacher)
        else {MediaKind.audio}
    )
    data = await file.read()
    media = await MediaService(db).save_upload(
        data=data,
        original_name=file.filename or "file",
        declared_content_type=file.content_type or "application/octet-stream",
        uploaded_by=user.id,
        allowed_kinds=allowed,
    )
    return MediaOut.model_validate(media)


@router.get("/{media_id}/meta", response_model=MediaOut)
async def get_meta(media_id: uuid.UUID, _user: CurrentUser, db: DbSession) -> MediaOut:
    return MediaOut.model_validate(await MediaService(db).get(media_id))


@router.get("/{media_id}")
async def download(media_id: uuid.UUID, _user: CurrentUser, db: DbSession) -> Response:
    service = MediaService(db)
    media = await service.get(media_id)

    if settings.is_production:
        # Nginx faylni o'zi uzatadi (Python band bo'lmaydi, range/seek tekin)
        return Response(
            status_code=200,
            headers={
                "X-Accel-Redirect": service.internal_uri(media),
                "Content-Type": media.content_type,
                "Content-Disposition": f'inline; filename="{media.original_name}"',
            },
        )
    return FileResponse(
        service.disk_path(media),
        media_type=media.content_type,
        filename=media.original_name,
    )
