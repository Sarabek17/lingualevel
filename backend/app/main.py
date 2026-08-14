"""FastAPI app factory — barcha modul routerlarini ulaydi."""

from __future__ import annotations

from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from app.core.config import settings
from app.core.db import DbCommitMiddleware
from app.core.exceptions import (
    AppError,
    app_error_handler,
    unhandled_error_handler,
)
from app.core.logging import RequestContextMiddleware, configure_logging
from app.modules.analytics.router import admin_router as analytics_admin_router
from app.modules.analytics.router import router as analytics_router
from app.modules.analytics.subscriber import register_analytics_subscribers
from app.modules.content.router import router as content_router
from app.modules.media.router import router as media_router
from app.modules.notifications.router import router as notifications_router
from app.modules.notifications.subscriber import register_notification_subscribers
from app.modules.path.router import router as path_router
from app.modules.speaking.router import review_router as speaking_review_router
from app.modules.speaking.router import router as speaking_router
from app.modules.testing.exam_router import admin_router as exams_admin_router
from app.modules.testing.exam_router import router as exams_router
from app.modules.testing.router import admin_router as testing_admin_router
from app.modules.testing.router import router as testing_router
from app.modules.users.router import auth_router, users_router
from app.modules.vocab.router import admin_router as vocab_admin_router
from app.modules.vocab.router import router as vocab_router
from app.modules.writing.router import review_router as writing_review_router
from app.modules.writing.router import router as writing_router


def create_app() -> FastAPI:
    configure_logging()

    app = FastAPI(
        title=settings.app_name,
        version="0.1.0",
        docs_url="/api/docs",
        openapi_url="/api/openapi.json",
    )

    # DbCommitMiddleware BIRINCHI qo'shiladi → eng ichkarida bo'ladi (routing'ga eng yaqin),
    # ya'ni tranzaksiya javob mijozga ketishidan oldin commit qilinadi.
    app.add_middleware(DbCommitMiddleware)
    app.add_middleware(RequestContextMiddleware)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.cors_origins,
        allow_credentials=True,
        allow_methods=["*"],
        allow_headers=["*"],
    )

    app.add_exception_handler(AppError, app_error_handler)
    app.add_exception_handler(Exception, unhandled_error_handler)

    # Domen hodisalari tinglovchilari
    register_analytics_subscribers()
    register_notification_subscribers()

    # Routerlar (barchasi /api/v1 ostida)
    p = settings.api_prefix
    for router in (
        auth_router,
        users_router,
        content_router,
        media_router,
        notifications_router,
        path_router,
        testing_router,
        testing_admin_router,
        exams_router,
        exams_admin_router,
        writing_router,
        writing_review_router,
        speaking_router,
        speaking_review_router,
        vocab_router,
        vocab_admin_router,
        analytics_router,
        analytics_admin_router,
    ):
        app.include_router(router, prefix=p)

    @app.get("/health", tags=["system"])
    async def health() -> dict[str, str]:
        return {"status": "ok", "app": settings.app_name}

    return app


app = create_app()
