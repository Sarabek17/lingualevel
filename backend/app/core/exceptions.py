"""Yagona xatolik ierarxiyasi va global handler.

Frontend `error.code` bo'yicha i18n xabar ko'rsatadi — shuning uchun kod
mashina-o'qiydigan (SCREAMING_SNAKE), message esa insonga tushunarli.
"""

from __future__ import annotations

from typing import Any

from fastapi import Request, status
from fastapi.responses import JSONResponse


class AppError(Exception):
    """Barcha domen xatoliklari asosi."""

    status_code: int = status.HTTP_400_BAD_REQUEST
    code: str = "APP_ERROR"

    def __init__(
        self,
        message: str | None = None,
        *,
        details: dict[str, Any] | None = None,
    ) -> None:
        self.message = message or self.__class__.__name__
        self.details = details or {}
        super().__init__(self.message)


class NotFoundError(AppError):
    status_code = status.HTTP_404_NOT_FOUND
    code = "NOT_FOUND"


class ConflictError(AppError):
    status_code = status.HTTP_409_CONFLICT
    code = "CONFLICT"


class ValidationError(AppError):
    status_code = 422  # Unprocessable Content
    code = "VALIDATION_ERROR"


class AuthError(AppError):
    status_code = status.HTTP_401_UNAUTHORIZED
    code = "UNAUTHORIZED"


class PermissionError(AppError):  # noqa: A001 (domenga xos)
    status_code = status.HTTP_403_FORBIDDEN
    code = "FORBIDDEN"


class RateLimitError(AppError):
    status_code = status.HTTP_429_TOO_MANY_REQUESTS
    code = "RATE_LIMITED"


# ── Domenga xos xatoliklar (frontend shu code'lar bo'yicha xabar chiqaradi) ──


class LessonLockedError(PermissionError):
    code = "LESSON_LOCKED"


class AttemptLimitError(ConflictError):
    code = "ATTEMPT_LIMIT_REACHED"


class LevelLockedError(PermissionError):
    """Oldingi daraja imtihonidan o'tilmagan — bu daraja kontenti yopiq."""

    code = "LEVEL_LOCKED"


class ExamNotAvailableError(ConflictError):
    """Daraja imtihonini hozir boshlab bo'lmaydi (sabab `details.reason` da)."""

    code = "EXAM_NOT_AVAILABLE"


class AlreadyGradedError(ConflictError):
    code = "ALREADY_GRADED"


def _error_body(code: str, message: str, details: dict[str, Any]) -> dict[str, Any]:
    return {"error": {"code": code, "message": message, "details": details}}


async def app_error_handler(_request: Request, exc: AppError) -> JSONResponse:
    return JSONResponse(
        status_code=exc.status_code,
        content=_error_body(exc.code, exc.message, exc.details),
    )


async def unhandled_error_handler(_request: Request, exc: Exception) -> JSONResponse:
    # Ichki tafsilotlar mijozga chiqmaydi; log middleware to'liq yozadi.
    return JSONResponse(
        status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
        content=_error_body("INTERNAL_ERROR", "Ichki xatolik yuz berdi", {}),
    )
