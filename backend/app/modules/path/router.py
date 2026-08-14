"""Path HTTP endpoints — kursant o'quv yo'li, dars ochish, gamifikatsiya."""

from __future__ import annotations

import uuid

from fastapi import APIRouter

from app.core.deps import CurrentUser, DbSession
from app.modules.content.schemas import CourseOut
from app.modules.content.service import ContentService
from app.modules.path.schemas import (
    GameResultIn,
    GamificationSummary,
    LeaderboardEntry,
    LearningPathOut,
    ProgressionResult,
    StudentLessonOut,
)
from app.modules.path.service import PathService
from app.modules.testing.exam_service import LevelExamService
from app.modules.testing.service import TestingService

router = APIRouter(prefix="/learn", tags=["learning-path"])


@router.get("/courses", response_model=list[CourseOut])
async def list_published_courses(_user: CurrentUser, db: DbSession) -> list[CourseOut]:
    """Kursant ko'radigan e'lon qilingan kurslar ro'yxati."""
    courses = await ContentService(db).list_courses(only_published=True)
    return [CourseOut.model_validate(c) for c in courses]


@router.get("/courses/{course_id}/path", response_model=LearningPathOut)
async def get_path(course_id: uuid.UUID, user: CurrentUser, db: DbSession) -> LearningPathOut:
    # Daraja imtihonidan o'tilmagan bo'lsa kursning yo'li ham ko'rinmaydi
    await LevelExamService(db).ensure_course_accessible(user, course_id)
    return await PathService(db).build_path(user, course_id)


@router.get("/lessons/{lesson_id}", response_model=StudentLessonOut)
async def open_lesson(
    lesson_id: uuid.UUID, user: CurrentUser, db: DbSession
) -> StudentLessonOut:
    # PathService ochilishni tekshiradi + kontentni beradi; TestingService test ID'sini
    # topadi. Router xizmatlarni birlashtiradi (modullararo bog'liqlik yo'q).
    await LevelExamService(db).ensure_lesson_accessible(user, lesson_id)
    lesson = await PathService(db).get_lesson_for_student(user, lesson_id)
    test_id = await TestingService(db).find_lesson_test_id(lesson_id)
    return StudentLessonOut.model_validate(lesson).model_copy(update={"test_id": test_id})


@router.post("/sections/{section_id}/game-result", response_model=ProgressionResult)
async def submit_game_result(
    section_id: uuid.UUID, payload: GameResultIn, user: CurrentUser, db: DbSession
) -> ProgressionResult:
    """O'yinli bo'lim tugadi — ball progress/XP/streak'ka yoziladi."""
    section = await ContentService(db).get_section(section_id)
    await LevelExamService(db).ensure_lesson_accessible(user, section.lesson_id)
    return await PathService(db).complete_game(user, section_id, payload.score_percent)


@router.get("/gamification", response_model=GamificationSummary)
async def gamification(user: CurrentUser, db: DbSession) -> GamificationSummary:
    return await PathService(db).gamification_summary(user)


@router.get("/leaderboard", response_model=list[LeaderboardEntry])
async def leaderboard(user: CurrentUser, db: DbSession, limit: int = 20) -> list[LeaderboardEntry]:
    return await PathService(db).leaderboard(limit)
