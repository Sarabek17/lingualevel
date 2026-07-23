"""Users HTTP endpoints — ingichka: DTO validatsiya + service chaqiruv."""

from __future__ import annotations

import uuid
from typing import Annotated

from fastapi import APIRouter, Depends, status

from app.core.deps import CurrentUser, DbSession, require_admin
from app.core.pagination import Page, PageParams
from app.core.redis import RedisDep
from app.modules.users.models import UserRole
from app.modules.users.rate_limit import LoginRateLimiter
from app.modules.users.schemas import (
    LoginRequest,
    PasswordReset,
    RefreshRequest,
    TokenPair,
    UserCreate,
    UserOut,
    UserUpdate,
)
from app.modules.users.service import UserService

auth_router = APIRouter(prefix="/auth", tags=["auth"])
users_router = APIRouter(prefix="/users", tags=["users"])


# ── Auth ──
@auth_router.post("/login", response_model=TokenPair)
async def login(payload: LoginRequest, db: DbSession, redis: RedisDep) -> TokenPair:
    service = UserService(db, LoginRateLimiter(redis))
    return await service.authenticate(payload.username, payload.password)


@auth_router.post("/refresh", response_model=TokenPair)
async def refresh(payload: RefreshRequest, db: DbSession) -> TokenPair:
    return await UserService(db).refresh(payload.refresh_token)


@auth_router.get("/me", response_model=UserOut)
async def me(current_user: CurrentUser) -> UserOut:
    return UserOut.model_validate(current_user)


# ── Foydalanuvchilar boshqaruvi (faqat admin) ──
@users_router.post(
    "",
    response_model=UserOut,
    status_code=status.HTTP_201_CREATED,
    dependencies=[Depends(require_admin)],
)
async def create_user(payload: UserCreate, db: DbSession) -> UserOut:
    user = await UserService(db).create_user(payload)
    return UserOut.model_validate(user)


@users_router.get("", response_model=Page[UserOut], dependencies=[Depends(require_admin)])
async def list_users(
    db: DbSession,
    params: Annotated[PageParams, Depends()],
    role: UserRole | None = None,
) -> Page[UserOut]:
    users, total = await UserService(db).list_users(params.offset, params.limit, role)
    return Page.create([UserOut.model_validate(u) for u in users], total, params)


@users_router.get("/{user_id}", response_model=UserOut, dependencies=[Depends(require_admin)])
async def get_user(user_id: uuid.UUID, db: DbSession) -> UserOut:
    return UserOut.model_validate(await UserService(db).get_user(user_id))


@users_router.patch("/{user_id}", response_model=UserOut, dependencies=[Depends(require_admin)])
async def update_user(user_id: uuid.UUID, payload: UserUpdate, db: DbSession) -> UserOut:
    return UserOut.model_validate(await UserService(db).update_user(user_id, payload))


@users_router.post(
    "/{user_id}/reset-password",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
async def reset_password(user_id: uuid.UUID, payload: PasswordReset, db: DbSession) -> None:
    await UserService(db).reset_password(user_id, payload.new_password)


@users_router.delete(
    "/{user_id}",
    status_code=status.HTTP_204_NO_CONTENT,
    dependencies=[Depends(require_admin)],
)
async def deactivate_user(user_id: uuid.UUID, db: DbSession) -> None:
    await UserService(db).deactivate(user_id)
