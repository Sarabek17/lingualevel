"""Parol xeshlash (argon2) va JWT token yaratish/tekshirish."""

from __future__ import annotations

import asyncio
import uuid
from datetime import UTC, datetime, timedelta
from typing import Any, Literal

import jwt
from argon2 import PasswordHasher
from argon2.exceptions import VerifyMismatchError

from app.core.config import settings
from app.core.exceptions import AuthError

# Argon2id parametrlari — OWASP tavsiyasi (Password Storage Cheat Sheet):
#   m=19 MiB, t=2, p=1.  Standart (m=64 MiB, t=3, p=4) CPU-only serverda ko'p
#   kursant bir vaqtda login qilganda xotira bandwidth va thread raqobatini
#   keskin oshiradi. p=1 har xesh bitta yadroda ishlashini ta'minlaydi — shunda
#   50 parallel login yadrolar bo'ylab tekis taqsimlanadi. Eski (og'ir) xeshlar
#   baribir tekshiriladi (parametrlar xesh satrida) va keyingi login'da avtomatik
#   yangi parametrlarga rehash qilinadi (authenticate -> needs_rehash).
_ph = PasswordHasher(time_cost=2, memory_cost=19456, parallelism=1)

TokenType = Literal["access", "refresh"]


def hash_password(plain: str) -> str:
    return _ph.hash(plain)


def verify_password(plain: str, hashed: str) -> bool:
    try:
        return _ph.verify(hashed, plain)
    except VerifyMismatchError:
        return False


def needs_rehash(hashed: str) -> bool:
    return _ph.check_needs_rehash(hashed)


# Async variantlar: argon2 (CPU-og'ir, GIL'ni bo'shatadi) event loop'ni bloklamasin.
# `asyncio.to_thread` ni ishlatib xeshlashni ishchi threadga o'tkazamiz — shunda
# ko'p kursant bir vaqtda login qilganda so'rovlar yadrolar bo'ylab parallellashadi.
async def hash_password_async(plain: str) -> str:
    return await asyncio.to_thread(hash_password, plain)


async def verify_password_async(plain: str, hashed: str) -> bool:
    return await asyncio.to_thread(verify_password, plain, hashed)


def _create_token(
    subject: str, token_type: TokenType, ttl: timedelta, extra: dict[str, Any]
) -> str:
    now = datetime.now(UTC)
    payload: dict[str, Any] = {
        "sub": subject,
        "type": token_type,
        "iat": int(now.timestamp()),
        "exp": int((now + ttl).timestamp()),
        "jti": str(uuid.uuid4()),
        **extra,
    }
    return jwt.encode(payload, settings.jwt_secret, algorithm=settings.jwt_algorithm)


def create_access_token(user_id: uuid.UUID, role: str) -> str:
    return _create_token(
        str(user_id),
        "access",
        timedelta(minutes=settings.access_ttl_minutes),
        {"role": role},
    )


def create_refresh_token(user_id: uuid.UUID) -> str:
    return _create_token(
        str(user_id),
        "refresh",
        timedelta(days=settings.refresh_ttl_days),
        {},
    )


def decode_token(token: str, expected_type: TokenType) -> dict[str, Any]:
    try:
        payload: dict[str, Any] = jwt.decode(
            token, settings.jwt_secret, algorithms=[settings.jwt_algorithm]
        )
    except jwt.ExpiredSignatureError as e:
        raise AuthError("Token muddati tugagan", details={"reason": "expired"}) from e
    except jwt.PyJWTError as e:
        raise AuthError("Token yaroqsiz", details={"reason": "invalid"}) from e

    if payload.get("type") != expected_type:
        raise AuthError("Token turi noto'g'ri", details={"reason": "wrong_type"})
    return payload
