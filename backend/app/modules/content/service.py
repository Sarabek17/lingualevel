"""Content service — kontent CRUD, publikatsiya, tartiblash biznes-qoidalari."""

from __future__ import annotations

import uuid
from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.events import CoursePublished, bus
from app.core.exceptions import NotFoundError
from app.modules.content.models import (
    Course,
    CourseModule,
    Lesson,
    LessonSection,
    PublishStatus,
)
from app.modules.content.repository import ContentRepository
from app.modules.content.schemas import (
    CourseIn,
    LessonIn,
    ModuleIn,
    ReorderRequest,
    SectionIn,
)
from app.modules.users.models import CEFRLevel


class ContentService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.repo = ContentRepository(db)

    # ── Course ──
    async def create_course(self, data: CourseIn) -> Course:
        course = Course(**data.model_dump())
        self.repo.add(course)
        await self.repo.flush()
        return course

    async def get_course(self, course_id: uuid.UUID) -> Course:
        course = await self.repo.get_course(course_id)
        if course is None:
            raise NotFoundError("Kurs topilmadi")
        return course

    async def list_courses(self, only_published: bool = False) -> list[Course]:
        return await self.repo.list_courses(only_published)

    async def update_course(self, course_id: uuid.UUID, data: CourseIn) -> Course:
        course = await self.get_course(course_id)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(course, field, value)
        await self.repo.flush()
        return course

    async def set_course_status(self, course_id: uuid.UUID, status: PublishStatus) -> Course:
        course = await self.get_course(course_id)
        was_published = course.status == PublishStatus.published
        course.status = status
        await self.repo.flush()
        if status == PublishStatus.published and not was_published:
            await bus.publish(CoursePublished(course_id=course.id, title=course.title))
        return course

    async def delete_course(self, course_id: uuid.UUID) -> None:
        course = await self.get_course(course_id)
        course.deleted_at = datetime.now(UTC)
        await self.repo.flush()

    # ── Module ──
    async def create_module(self, course_id: uuid.UUID, data: ModuleIn) -> CourseModule:
        await self.get_course(course_id)
        module = CourseModule(course_id=course_id, **data.model_dump())
        self.repo.add(module)
        await self.repo.flush()
        return module

    async def get_module(self, module_id: uuid.UUID) -> CourseModule:
        module = await self.repo.get_module(module_id)
        if module is None:
            raise NotFoundError("Modul topilmadi")
        return module

    async def list_modules(self, course_id: uuid.UUID) -> list[CourseModule]:
        return await self.repo.list_modules(course_id)

    async def update_module(self, module_id: uuid.UUID, data: ModuleIn) -> CourseModule:
        module = await self.get_module(module_id)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(module, field, value)
        await self.repo.flush()
        return module

    async def set_module_status(self, module_id: uuid.UUID, status: PublishStatus) -> CourseModule:
        module = await self.get_module(module_id)
        module.status = status
        await self.repo.flush()
        return module

    # ── Lesson ──
    async def create_lesson(self, module_id: uuid.UUID, data: LessonIn) -> Lesson:
        await self.get_module(module_id)
        lesson = Lesson(module_id=module_id, **data.model_dump())
        self.repo.add(lesson)
        await self.repo.flush()
        return lesson

    async def get_lesson(self, lesson_id: uuid.UUID) -> Lesson:
        lesson = await self.repo.get_lesson(lesson_id)
        if lesson is None:
            raise NotFoundError("Dars topilmadi")
        return lesson

    async def get_lesson_detail(self, lesson_id: uuid.UUID) -> Lesson:
        lesson = await self.repo.get_lesson_with_sections(lesson_id)
        if lesson is None:
            raise NotFoundError("Dars topilmadi")
        return lesson

    async def list_lessons(self, module_id: uuid.UUID) -> list[Lesson]:
        return await self.repo.list_lessons(module_id)

    async def ordered_published_lessons(self, course_id: uuid.UUID) -> list[Lesson]:
        """O'quv yo'li tartibidagi e'lon qilingan darslar (path moduli uchun)."""
        return await self.repo.list_published_lessons_for_course(course_id)

    async def course_of_lesson(self, lesson_id: uuid.UUID) -> uuid.UUID:
        lesson = await self.get_lesson(lesson_id)
        module = await self.get_module(lesson.module_id)
        return module.course_id

    async def level_of_lesson(self, lesson_id: uuid.UUID) -> CEFRLevel:
        """Dars qaysi CEFR darajasiga tegishli (daraja imtihoni qulfi uchun)."""
        course = await self.get_course(await self.course_of_lesson(lesson_id))
        return course.level

    async def published_lesson_ids_by_level(self) -> dict[CEFRLevel, list[uuid.UUID]]:
        """E'lon qilingan darslar daraja bo'yicha guruhlangan holda."""
        return await self.repo.published_lesson_ids_by_level()

    async def update_lesson(self, lesson_id: uuid.UUID, data: LessonIn) -> Lesson:
        lesson = await self.get_lesson(lesson_id)
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(lesson, field, value)
        await self.repo.flush()
        return lesson

    async def set_lesson_status(self, lesson_id: uuid.UUID, status: PublishStatus) -> Lesson:
        lesson = await self.get_lesson(lesson_id)
        lesson.status = status
        await self.repo.flush()
        return lesson

    # ── Section ──
    async def get_section(self, section_id: uuid.UUID) -> LessonSection:
        section = await self.repo.get_section(section_id)
        if section is None:
            raise NotFoundError("Bo'lim topilmadi")
        return section

    async def add_section(self, lesson_id: uuid.UUID, data: SectionIn) -> LessonSection:
        await self.get_lesson(lesson_id)
        order = data.order_index or await self.repo.next_section_order(lesson_id)
        section = LessonSection(
            lesson_id=lesson_id,
            type=data.type,
            order_index=order,
            body=data.body,
            media_id=data.media_id,
            transcript=data.transcript,
            payload=data.payload,
        )
        self.repo.add(section)
        await self.repo.flush()
        return section

    async def update_section(self, section_id: uuid.UUID, data: SectionIn) -> LessonSection:
        section = await self.repo.get_section(section_id)
        if section is None:
            raise NotFoundError("Bo'lim topilmadi")
        for field, value in data.model_dump(exclude_unset=True).items():
            setattr(section, field, value)
        await self.repo.flush()
        return section

    async def delete_section(self, section_id: uuid.UUID) -> None:
        section = await self.repo.get_section(section_id)
        if section is None:
            raise NotFoundError("Bo'lim topilmadi")
        await self.repo.delete(section)
        await self.repo.flush()

    # ── Tartiblash (drag-drop) ──
    async def reorder_lessons(self, module_id: uuid.UUID, req: ReorderRequest) -> list[Lesson]:
        lessons = {lesson.id: lesson for lesson in await self.repo.list_lessons(module_id)}
        for item in req.items:
            if item.id in lessons:
                lessons[item.id].order_index = item.order_index
        await self.repo.flush()
        return sorted(lessons.values(), key=lambda x: x.order_index)

    async def reorder_modules(self, course_id: uuid.UUID, req: ReorderRequest) -> list[CourseModule]:
        modules = {m.id: m for m in await self.repo.list_modules(course_id)}
        for item in req.items:
            if item.id in modules:
                modules[item.id].order_index = item.order_index
        await self.repo.flush()
        return sorted(modules.values(), key=lambda x: x.order_index)
