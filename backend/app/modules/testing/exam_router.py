"""Daraja imtihoni HTTP endpointlari — kursant oqimi + o'qituvchi paneli."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, Query, status

from app.core.deps import CurrentUser, DbSession, require_staff
from app.modules.testing.exam_schemas import (
    AdminLevelRow,
    BankPage,
    BankQuestionOut,
    BulkQuestionsIn,
    BulkQuestionsOut,
    ExamAttemptDetail,
    ExamAttemptPage,
    ExamConfigIn,
    ExamConfigOut,
    ExamStudentResult,
    StudentLevelOut,
)
from app.modules.testing.exam_service import LevelExamService
from app.modules.testing.schemas import AttemptStartOut, QuestionCreate
from app.modules.testing.service import TestingService
from app.modules.users.models import CEFRLevel

# ── Kursant ──
router = APIRouter(prefix="/exams", tags=["level-exams"])


@router.get("/levels", response_model=list[StudentLevelOut])
async def my_levels(user: CurrentUser, db: DbSession) -> list[StudentLevelOut]:
    """Darajalar xaritasi: qaysi biri ochiq, darslar X/Y, imtihon holati."""
    return await LevelExamService(db).student_levels(user)


@router.post("/levels/{level}/attempts", response_model=AttemptStartOut)
async def start_level_exam(
    level: CEFRLevel, user: CurrentUser, db: DbSession
) -> AttemptStartOut:
    """Daraja imtihonini boshlaydi — bankdan 100 ta savol tasodifiy tushadi.

    Topshirish mavjud `/testing/attempts/{id}/submit` orqali.
    """
    return await TestingService(db).start_level_exam(user, level)


# ── O'qituvchi / admin ──
admin_router = APIRouter(
    prefix="/exams/admin", tags=["level-exams-admin"], dependencies=[Depends(require_staff)]
)


@admin_router.get("/levels", response_model=list[AdminLevelRow])
async def admin_levels(db: DbSession) -> list[AdminLevelRow]:
    """Barcha darajalar: kurs/dars soni, imtihon sozlamalari, bank holati, statistika."""
    return await LevelExamService(db).admin_levels()


@admin_router.post("/levels/{level}/exam", response_model=ExamConfigOut)
async def upsert_exam(level: CEFRLevel, payload: ExamConfigIn, db: DbSession) -> ExamConfigOut:
    """Daraja imtihonini yaratadi yoki sozlamalarini yangilaydi."""
    return await LevelExamService(db).upsert_exam(level, payload)


@admin_router.delete("/levels/{level}/exam", status_code=status.HTTP_204_NO_CONTENT)
async def delete_exam(level: CEFRLevel, db: DbSession) -> None:
    """Imtihonni olib tashlaydi — bu daraja endi keyingisini bloklamaydi."""
    await LevelExamService(db).delete_exam(level)


@admin_router.get("/levels/{level}/questions", response_model=BankPage)
async def list_bank(
    level: CEFRLevel,
    db: DbSession,
    page: int = Query(default=1, ge=1),
    size: int = Query(default=20, ge=1, le=200),
) -> BankPage:
    return await LevelExamService(db).list_bank(level, page, size)


@admin_router.post(
    "/levels/{level}/questions",
    response_model=BankQuestionOut,
    status_code=status.HTTP_201_CREATED,
)
async def add_bank_question(
    level: CEFRLevel, payload: QuestionCreate, db: DbSession
) -> BankQuestionOut:
    """Bankka bitta savol qo'shadi (audio uchun `media_id` berilishi mumkin)."""
    return await LevelExamService(db).add_question(level, payload)


@admin_router.post("/levels/{level}/questions/bulk", response_model=BulkQuestionsOut)
async def add_bank_questions_bulk(
    level: CEFRLevel, payload: BulkQuestionsIn, db: DbSession
) -> BulkQuestionsOut:
    """Ommaviy yuklash — o'qituvchi bir vaqtda istalgancha savol qo'shadi."""
    return await LevelExamService(db).add_questions_bulk(level, payload.questions)


@admin_router.delete(
    "/levels/{level}/questions/{question_id}", status_code=status.HTTP_204_NO_CONTENT
)
async def remove_bank_question(
    level: CEFRLevel, question_id: uuid.UUID, db: DbSession
) -> None:
    await LevelExamService(db).remove_question(level, question_id)


@admin_router.get("/levels/{level}/results", response_model=list[ExamStudentResult])
async def exam_results(level: CEFRLevel, db: DbSession) -> list[ExamStudentResult]:
    """Kursantlar kesimida natijalar (eng yaxshi ball, urinishlar, o'tdi/yiqildi)."""
    return await LevelExamService(db).results(level)


@admin_router.get("/levels/{level}/attempts", response_model=ExamAttemptPage)
async def exam_attempts(
    level: CEFRLevel,
    db: DbSession,
    page: int = Query(default=1, ge=1),
    size: int = Query(default=25, ge=1, le=200),
) -> ExamAttemptPage:
    return await LevelExamService(db).attempts_page(level, page, size)


@admin_router.get("/attempts/{attempt_id}", response_model=ExamAttemptDetail)
async def attempt_detail(attempt_id: uuid.UUID, db: DbSession) -> ExamAttemptDetail:
    """Bitta urinish tafsiloti: har savol, kursant javobi, to'g'ri javob."""
    return await LevelExamService(db).attempt_detail(attempt_id)
