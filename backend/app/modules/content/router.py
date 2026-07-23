"""Content HTTP endpoints — admin kontent konstruktori.

Kursant kontentni bu yerdan EMAS, `path` moduli orqali (ochilish tekshiruvi bilan) oladi.
"""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, status

from app.core.deps import DbSession, require_staff
from app.modules.content.schemas import (
    CourseIn,
    CourseOut,
    LessonDetailOut,
    LessonIn,
    LessonOut,
    ModuleIn,
    ModuleOut,
    PublishRequest,
    ReorderRequest,
    SectionIn,
    SectionOut,
)
from app.modules.content.service import ContentService

router = APIRouter(prefix="/content", tags=["content"], dependencies=[Depends(require_staff)])


# ── Courses ──
@router.post("/courses", response_model=CourseOut, status_code=status.HTTP_201_CREATED)
async def create_course(payload: CourseIn, db: DbSession) -> CourseOut:
    return CourseOut.model_validate(await ContentService(db).create_course(payload))


@router.get("/courses", response_model=list[CourseOut])
async def list_courses(db: DbSession) -> list[CourseOut]:
    courses = await ContentService(db).list_courses()
    return [CourseOut.model_validate(c) for c in courses]


@router.get("/courses/{course_id}", response_model=CourseOut)
async def get_course(course_id: uuid.UUID, db: DbSession) -> CourseOut:
    return CourseOut.model_validate(await ContentService(db).get_course(course_id))


@router.put("/courses/{course_id}", response_model=CourseOut)
async def update_course(course_id: uuid.UUID, payload: CourseIn, db: DbSession) -> CourseOut:
    return CourseOut.model_validate(await ContentService(db).update_course(course_id, payload))


@router.post("/courses/{course_id}/status", response_model=CourseOut)
async def publish_course(course_id: uuid.UUID, payload: PublishRequest, db: DbSession) -> CourseOut:
    return CourseOut.model_validate(
        await ContentService(db).set_course_status(course_id, payload.status)
    )


@router.delete("/courses/{course_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_course(course_id: uuid.UUID, db: DbSession) -> None:
    await ContentService(db).delete_course(course_id)


@router.post("/courses/{course_id}/modules/reorder", response_model=list[ModuleOut])
async def reorder_modules(
    course_id: uuid.UUID, payload: ReorderRequest, db: DbSession
) -> list[ModuleOut]:
    modules = await ContentService(db).reorder_modules(course_id, payload)
    return [ModuleOut.model_validate(m) for m in modules]


# ── Modules ──
@router.post(
    "/courses/{course_id}/modules", response_model=ModuleOut, status_code=status.HTTP_201_CREATED
)
async def create_module(course_id: uuid.UUID, payload: ModuleIn, db: DbSession) -> ModuleOut:
    return ModuleOut.model_validate(await ContentService(db).create_module(course_id, payload))


@router.get("/courses/{course_id}/modules", response_model=list[ModuleOut])
async def list_modules(course_id: uuid.UUID, db: DbSession) -> list[ModuleOut]:
    modules = await ContentService(db).list_modules(course_id)
    return [ModuleOut.model_validate(m) for m in modules]


@router.put("/modules/{module_id}", response_model=ModuleOut)
async def update_module(module_id: uuid.UUID, payload: ModuleIn, db: DbSession) -> ModuleOut:
    return ModuleOut.model_validate(await ContentService(db).update_module(module_id, payload))


@router.post("/modules/{module_id}/status", response_model=ModuleOut)
async def publish_module(module_id: uuid.UUID, payload: PublishRequest, db: DbSession) -> ModuleOut:
    return ModuleOut.model_validate(
        await ContentService(db).set_module_status(module_id, payload.status)
    )


@router.post("/modules/{module_id}/lessons/reorder", response_model=list[LessonOut])
async def reorder_lessons(
    module_id: uuid.UUID, payload: ReorderRequest, db: DbSession
) -> list[LessonOut]:
    lessons = await ContentService(db).reorder_lessons(module_id, payload)
    return [LessonOut.model_validate(lesson) for lesson in lessons]


# ── Lessons ──
@router.post(
    "/modules/{module_id}/lessons", response_model=LessonOut, status_code=status.HTTP_201_CREATED
)
async def create_lesson(module_id: uuid.UUID, payload: LessonIn, db: DbSession) -> LessonOut:
    return LessonOut.model_validate(await ContentService(db).create_lesson(module_id, payload))


@router.get("/modules/{module_id}/lessons", response_model=list[LessonOut])
async def list_lessons(module_id: uuid.UUID, db: DbSession) -> list[LessonOut]:
    lessons = await ContentService(db).list_lessons(module_id)
    return [LessonOut.model_validate(lesson) for lesson in lessons]


@router.get("/lessons/{lesson_id}", response_model=LessonDetailOut)
async def get_lesson(lesson_id: uuid.UUID, db: DbSession) -> LessonDetailOut:
    return LessonDetailOut.model_validate(await ContentService(db).get_lesson_detail(lesson_id))


@router.put("/lessons/{lesson_id}", response_model=LessonOut)
async def update_lesson(lesson_id: uuid.UUID, payload: LessonIn, db: DbSession) -> LessonOut:
    return LessonOut.model_validate(await ContentService(db).update_lesson(lesson_id, payload))


@router.post("/lessons/{lesson_id}/status", response_model=LessonOut)
async def publish_lesson(lesson_id: uuid.UUID, payload: PublishRequest, db: DbSession) -> LessonOut:
    return LessonOut.model_validate(
        await ContentService(db).set_lesson_status(lesson_id, payload.status)
    )


# ── Sections ──
@router.post(
    "/lessons/{lesson_id}/sections", response_model=SectionOut, status_code=status.HTTP_201_CREATED
)
async def add_section(lesson_id: uuid.UUID, payload: SectionIn, db: DbSession) -> SectionOut:
    return SectionOut.model_validate(await ContentService(db).add_section(lesson_id, payload))


@router.put("/sections/{section_id}", response_model=SectionOut)
async def update_section(section_id: uuid.UUID, payload: SectionIn, db: DbSession) -> SectionOut:
    return SectionOut.model_validate(await ContentService(db).update_section(section_id, payload))


@router.delete("/sections/{section_id}", status_code=status.HTTP_204_NO_CONTENT)
async def delete_section(section_id: uuid.UUID, db: DbSession) -> None:
    await ContentService(db).delete_section(section_id)
