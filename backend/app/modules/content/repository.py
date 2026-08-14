"""Content repository — faqat SQL/ORM."""

from __future__ import annotations

import uuid

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession
from sqlalchemy.orm import selectinload

from app.modules.content.models import (
    Course,
    CourseModule,
    Lesson,
    LessonSection,
    PublishStatus,
)
from app.modules.users.models import CEFRLevel


class ContentRepository:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    # ── Course ──
    async def get_course(self, course_id: uuid.UUID) -> Course | None:
        return await self.db.scalar(
            select(Course).where(Course.id == course_id, Course.deleted_at.is_(None))
        )

    async def list_courses(self, only_published: bool = False) -> list[Course]:
        stmt = select(Course).where(Course.deleted_at.is_(None))
        if only_published:
            stmt = stmt.where(Course.status == PublishStatus.published)
        rows = await self.db.scalars(stmt.order_by(Course.order_index))
        return list(rows)

    # ── Module ──
    async def get_module(self, module_id: uuid.UUID) -> CourseModule | None:
        return await self.db.scalar(
            select(CourseModule).where(
                CourseModule.id == module_id, CourseModule.deleted_at.is_(None)
            )
        )

    async def list_modules(self, course_id: uuid.UUID) -> list[CourseModule]:
        rows = await self.db.scalars(
            select(CourseModule)
            .where(CourseModule.course_id == course_id, CourseModule.deleted_at.is_(None))
            .order_by(CourseModule.order_index)
        )
        return list(rows)

    # ── Lesson ──
    async def get_lesson(self, lesson_id: uuid.UUID) -> Lesson | None:
        return await self.db.scalar(
            select(Lesson).where(Lesson.id == lesson_id, Lesson.deleted_at.is_(None))
        )

    async def get_lesson_with_sections(self, lesson_id: uuid.UUID) -> Lesson | None:
        return await self.db.scalar(
            select(Lesson)
            .where(Lesson.id == lesson_id, Lesson.deleted_at.is_(None))
            .options(selectinload(Lesson.sections))
        )

    async def list_lessons(self, module_id: uuid.UUID) -> list[Lesson]:
        rows = await self.db.scalars(
            select(Lesson)
            .where(Lesson.module_id == module_id, Lesson.deleted_at.is_(None))
            .order_by(Lesson.order_index)
        )
        return list(rows)

    async def list_published_lessons_for_course(self, course_id: uuid.UUID) -> list[Lesson]:
        """Kurs bo'yicha e'lon qilingan darslar — o'quv yo'li tartibida (modul→dars)."""
        rows = await self.db.scalars(
            select(Lesson)
            .join(CourseModule, Lesson.module_id == CourseModule.id)
            .where(
                CourseModule.course_id == course_id,
                CourseModule.status == PublishStatus.published,
                CourseModule.deleted_at.is_(None),
                Lesson.status == PublishStatus.published,
                Lesson.deleted_at.is_(None),
            )
            .order_by(CourseModule.order_index, Lesson.order_index)
        )
        return list(rows)

    async def published_lesson_ids_by_level(self) -> dict[CEFRLevel, list[uuid.UUID]]:
        """Barcha e'lon qilingan darslar CEFR darajasi bo'yicha — bitta so'rovda.

        Daraja imtihoni "darajaning hamma darsi tugadimi?" savoliga javob berish uchun
        ishlatadi (kurs → modul → dars zanjiri bo'ylab N so'rov o'rniga bittasi).
        """
        rows = await self.db.execute(
            select(Course.level, Lesson.id)
            .join(CourseModule, CourseModule.course_id == Course.id)
            .join(Lesson, Lesson.module_id == CourseModule.id)
            .where(
                Course.status == PublishStatus.published,
                Course.deleted_at.is_(None),
                CourseModule.status == PublishStatus.published,
                CourseModule.deleted_at.is_(None),
                Lesson.status == PublishStatus.published,
                Lesson.deleted_at.is_(None),
            )
        )
        grouped: dict[CEFRLevel, list[uuid.UUID]] = {}
        for level, lesson_id in rows.all():
            grouped.setdefault(level, []).append(lesson_id)
        return grouped

    # ── Section ──
    async def get_section(self, section_id: uuid.UUID) -> LessonSection | None:
        return await self.db.get(LessonSection, section_id)

    async def next_section_order(self, lesson_id: uuid.UUID) -> int:
        current = await self.db.scalar(
            select(func.max(LessonSection.order_index)).where(
                LessonSection.lesson_id == lesson_id
            )
        )
        return (current or 0) + 1

    # ── Umumiy ──
    def add(self, obj: object) -> None:
        self.db.add(obj)

    async def flush(self) -> None:
        await self.db.flush()

    async def delete(self, obj: object) -> None:
        await self.db.delete(obj)
