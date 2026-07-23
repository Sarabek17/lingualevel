"""Analitika HTTP endpoints."""

from __future__ import annotations

from fastapi import APIRouter, Depends
from fastapi.responses import StreamingResponse

from app.core.deps import CurrentUser, DbSession, require_staff
from app.modules.analytics.schemas import (
    AdminStudentRow,
    StudentDashboard,
    StuckStudent,
    WeakTopic,
)
from app.modules.analytics.service import AnalyticsService

# ── Kursant ──
router = APIRouter(prefix="/analytics", tags=["analytics"])


@router.get("/me/dashboard", response_model=StudentDashboard)
async def my_dashboard(user: CurrentUser, db: DbSession) -> StudentDashboard:
    return await AnalyticsService(db).student_dashboard(user)


# ── Admin/o'qituvchi ──
admin_router = APIRouter(
    prefix="/analytics/admin", tags=["analytics-admin"], dependencies=[Depends(require_staff)]
)


@admin_router.get("/students", response_model=list[AdminStudentRow])
async def students(db: DbSession) -> list[AdminStudentRow]:
    return await AnalyticsService(db).admin_students()


@admin_router.get("/stuck", response_model=list[StuckStudent])
async def stuck(db: DbSession, min_attempts: int = 3) -> list[StuckStudent]:
    return await AnalyticsService(db).stuck_students(min_attempts)


@admin_router.get("/weak-topics", response_model=list[WeakTopic])
async def weak_topics(db: DbSession) -> list[WeakTopic]:
    return await AnalyticsService(db).weak_topics()


@admin_router.get("/students/export")
async def export_students(db: DbSession) -> StreamingResponse:
    data = await AnalyticsService(db).export_students_xlsx()
    return StreamingResponse(
        iter([data]),
        media_type="application/vnd.openxmlformats-officedocument.spreadsheetml.sheet",
        headers={"Content-Disposition": 'attachment; filename="kursantlar.xlsx"'},
    )
