"""Notifications HTTP endpoints — qo'ng'iroqcha paneli uchun."""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends

from app.core.deps import CurrentUser, DbSession
from app.core.pagination import Page, PageParams
from app.modules.notifications.schemas import (
    NotificationOut,
    ReadAllOut,
    UnreadCountOut,
)
from app.modules.notifications.service import NotificationService

router = APIRouter(prefix="/notifications", tags=["notifications"])


@router.get("", response_model=Page[NotificationOut])
async def list_notifications(
    user: CurrentUser, db: DbSession, params: Annotated[PageParams, Depends()]
) -> Page[NotificationOut]:
    items, total = await NotificationService(db).list_page(user, params)
    return Page.create([NotificationOut.model_validate(n) for n in items], total, params)


@router.get("/unread-count", response_model=UnreadCountOut)
async def unread_count(user: CurrentUser, db: DbSession) -> UnreadCountOut:
    return UnreadCountOut(count=await NotificationService(db).unread_count(user))


@router.post("/read-all", response_model=ReadAllOut)
async def mark_all_read(user: CurrentUser, db: DbSession) -> ReadAllOut:
    return ReadAllOut(updated=await NotificationService(db).mark_all_read(user))


@router.post("/{notification_id}/read", response_model=NotificationOut)
async def mark_read(
    notification_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> NotificationOut:
    return NotificationOut.model_validate(
        await NotificationService(db).mark_read(user, notification_id)
    )
