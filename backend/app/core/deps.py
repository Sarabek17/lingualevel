"""Umumiy FastAPI dependency'lar: DB sessiya, joriy foydalanuvchi, rol nazorati."""

from __future__ import annotations

import uuid
from collections.abc import AsyncIterator
from typing import Annotated

from fastapi import Depends
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.db import get_db
from app.core.exceptions import AuthError, PermissionError
from app.core.security import decode_token
from app.modules.users.models import User, UserRole

_bearer = HTTPBearer(auto_error=False)

DbSession = Annotated[AsyncSession, Depends(get_db)]


async def get_db_session(db: DbSession) -> AsyncIterator[AsyncSession]:  # qulaylik uchun alias
    yield db


async def get_current_user(
    db: DbSession,
    creds: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> User:
    if creds is None:
        raise AuthError("Avtorizatsiya talab qilinadi", details={"reason": "missing_token"})

    payload = decode_token(creds.credentials, expected_type="access")
    try:
        user_id = uuid.UUID(payload["sub"])
    except (KeyError, ValueError) as e:
        raise AuthError("Token yaroqsiz", details={"reason": "bad_subject"}) from e

    user = await db.scalar(select(User).where(User.id == user_id, User.deleted_at.is_(None)))
    if user is None or not user.is_active:
        raise AuthError("Foydalanuvchi topilmadi yoki bloklangan", details={"reason": "inactive"})
    return user


CurrentUser = Annotated[User, Depends(get_current_user)]


def require_role(*roles: UserRole):
    """Rol nazorati dependency zavodi: `Depends(require_role(UserRole.admin))`."""

    async def _checker(user: CurrentUser) -> User:
        if user.role not in roles:
            raise PermissionError(
                "Bu amal uchun ruxsat yo'q",
                details={"required": [r.value for r in roles], "actual": user.role.value},
            )
        return user

    return _checker


# Qulaylik alias'lar
require_admin = require_role(UserRole.admin)
require_staff = require_role(UserRole.admin, UserRole.teacher)
