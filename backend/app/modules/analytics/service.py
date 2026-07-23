"""Analitika service — dashboardlar va hisobotlar.

Eslatma: analitika — ko'ndalang (cross-cutting) hisobot moduli. U boshqa modullar
JADVALLARIDAN faqat O'QISH uchun so'rov qiladi (yozmaydi) — bu reporting uchun
ataylab qilingan istisno.
"""

from __future__ import annotations

import io

from sqlalchemy import case, desc, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.modules.analytics.models import ActivityLog
from app.modules.analytics.schemas import (
    AdminStudentRow,
    RecentActivity,
    SkillScore,
    StudentDashboard,
    StuckStudent,
    WeakTopic,
)
from app.modules.content.models import Lesson
from app.modules.path.models import LessonState, UserLessonProgress
from app.modules.testing.models import Answer, Attempt, AttemptStatus, Question, Test
from app.modules.users.models import User, UserRole


class AnalyticsService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db

    # ── Kursant dashboard ──
    async def student_dashboard(self, user: User) -> StudentDashboard:
        # Ko'nikma bo'yicha o'rtacha ball: attempt → test → lesson.skill
        skill_rows = await self.db.execute(
            select(
                Lesson.skill,
                func.avg(Attempt.score_percent),
                func.count(Attempt.id),
            )
            .join(Test, Attempt.test_id == Test.id)
            .join(Lesson, Test.lesson_id == Lesson.id)
            .where(
                Attempt.user_id == user.id,
                Attempt.status == AttemptStatus.graded,
            )
            .group_by(Lesson.skill)
        )
        skill_scores = [
            SkillScore(skill=skill, avg_score=round(float(avg or 0), 1), attempts=int(cnt))
            for skill, avg, cnt in skill_rows.all()
        ]

        completed = (
            await self.db.scalar(
                select(func.count(UserLessonProgress.id)).where(
                    UserLessonProgress.user_id == user.id,
                    UserLessonProgress.status == LessonState.completed,
                )
            )
        ) or 0

        recent_rows = await self.db.scalars(
            select(ActivityLog)
            .where(ActivityLog.user_id == user.id)
            .order_by(desc(ActivityLog.occurred_at))
            .limit(15)
        )
        recent = [
            RecentActivity(
                lesson_id=r.lesson_id,
                activity_type=r.activity_type,
                score_percent=r.score_percent,
                passed=r.passed,
                occurred_at=r.occurred_at,
            )
            for r in recent_rows
        ]

        return StudentDashboard(
            xp_total=user.xp_total,
            streak_days=user.streak_days,
            completed_lessons=completed,
            skill_scores=skill_scores,
            recent=recent,
        )

    # ── Admin: barcha kursantlar ──
    async def admin_students(self) -> list[AdminStudentRow]:
        completed_sq = (
            select(
                UserLessonProgress.user_id,
                func.count(UserLessonProgress.id).label("completed"),
            )
            .where(UserLessonProgress.status == LessonState.completed)
            .group_by(UserLessonProgress.user_id)
            .subquery()
        )
        rows = await self.db.execute(
            select(
                User.id,
                User.full_name,
                User.username,
                User.level,
                User.xp_total,
                User.streak_days,
                func.coalesce(completed_sq.c.completed, 0),
                User.last_active_date,
            )
            .outerjoin(completed_sq, completed_sq.c.user_id == User.id)
            .where(
                User.role == UserRole.student,
                User.deleted_at.is_(None),
            )
            .order_by(desc(User.xp_total))
        )
        return [
            AdminStudentRow(
                user_id=r[0],
                full_name=r[1],
                username=r[2],
                level=r[3].value,
                xp_total=r[4],
                streak_days=r[5],
                completed_lessons=int(r[6]),
                last_active_date=r[7],
            )
            for r in rows.all()
        ]

    # ── Admin: "tiqilib qolgan" kursantlar ──
    async def stuck_students(self, min_attempts: int = 3) -> list[StuckStudent]:
        rows = await self.db.execute(
            select(
                User.id,
                User.full_name,
                Lesson.id,
                Lesson.title,
                UserLessonProgress.attempts_count,
                UserLessonProgress.best_score,
            )
            .join(User, UserLessonProgress.user_id == User.id)
            .join(Lesson, UserLessonProgress.lesson_id == Lesson.id)
            .where(
                UserLessonProgress.status != LessonState.completed,
                UserLessonProgress.attempts_count >= min_attempts,
            )
            .order_by(desc(UserLessonProgress.attempts_count))
        )
        return [
            StuckStudent(
                user_id=r[0],
                full_name=r[1],
                lesson_id=r[2],
                lesson_title=r[3],
                attempts_count=r[4],
                best_score=r[5],
            )
            for r in rows.all()
        ]

    # ── Admin: zaif mavzular ──
    async def weak_topics(self, limit: int = 20) -> list[WeakTopic]:
        correct_expr = func.sum(case((Answer.is_correct.is_(True), 1), else_=0))
        total_expr = func.count(Answer.id)
        rows = await self.db.execute(
            select(
                Question.topic_tag,
                total_expr,
                correct_expr,
            )
            .join(Question, Answer.question_id == Question.id)
            .where(Question.topic_tag.is_not(None), Answer.is_correct.is_not(None))
            .group_by(Question.topic_tag)
            .having(total_expr >= 5)
            .order_by((correct_expr * 1.0 / total_expr).asc())
            .limit(limit)
        )
        return [
            WeakTopic(
                topic_tag=r[0],
                total_answers=int(r[1]),
                correct_ratio=round(float(r[2] or 0) / float(r[1]), 2) if r[1] else 0.0,
            )
            for r in rows.all()
        ]

    # ── Excel eksport ──
    async def export_students_xlsx(self) -> bytes:
        from openpyxl import Workbook

        students = await self.admin_students()
        wb = Workbook()
        ws = wb.active
        ws.title = "Kursantlar"
        ws.append(
            ["F.I.Sh.", "Login", "Daraja", "XP", "Streak", "Tugatilgan darslar", "Oxirgi faollik"]
        )
        for s in students:
            ws.append(
                [
                    s.full_name,
                    s.username,
                    s.level,
                    s.xp_total,
                    s.streak_days,
                    s.completed_lessons,
                    s.last_active_date.isoformat() if s.last_active_date else "",
                ]
            )
        buf = io.BytesIO()
        wb.save(buf)
        return buf.getvalue()
