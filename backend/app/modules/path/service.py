"""Path service — o'quv yo'li holati, ochilish, gamifikatsiya.

Bu modul `testing`/`vocab` tomonidan `on_activity_completed(...)` orqali chaqiriladi.
Analitika esa `ActivityCompleted` hodisasini alohida tinglaydi (bog'liqlik yo'q).
"""

from __future__ import annotations

import uuid

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.events import ActivityCompleted, bus
from app.core.exceptions import LessonLockedError, ValidationError
from app.modules.content.models import Lesson, PublishStatus, SectionType
from app.modules.content.service import ContentService
from app.modules.path.badges import BadgeContext, newly_earned
from app.modules.path.models import LessonState, UserLessonProgress
from app.modules.path.repository import PathRepository
from app.modules.path.schemas import (
    BadgeOut,
    GamificationSummary,
    LeaderboardEntry,
    LearningPathOut,
    PathModuleOut,
    PathNodeOut,
    ProgressionResult,
)
from app.modules.path.srs_clock import Clock, system_clock
from app.modules.path.streak import update_streak
from app.modules.path.unlock import (
    compute_states,
    next_lesson_to_unlock,
    stars_for_score,
)
from app.modules.users.models import User

# Daraja imtihonidan birinchi marta o'tganda beriladigan bonus XP
LEVEL_EXAM_XP = 200


class PathService:
    def __init__(self, db: AsyncSession, clock: Clock = system_clock) -> None:
        self.db = db
        self.repo = PathRepository(db)
        self.content = ContentService(db)
        self.clock = clock

    # ── Yo'l ko'rinishi ──
    async def build_path(self, user: User, course_id: uuid.UUID) -> LearningPathOut:
        course = await self.content.get_course(course_id)
        lessons = await self.content.ordered_published_lessons(course_id)
        progress_map = await self.repo.list_progress(user.id)
        completed_ids = {
            lid for lid, p in progress_map.items() if p.status == LessonState.completed
        }
        states = compute_states([lesson.id for lesson in lessons], completed_ids)

        modules = await self.content.list_modules(course_id)
        module_titles = {
            m.id: (m.title, m.order_index)
            for m in modules
            if m.status == PublishStatus.published
        }

        grouped: dict[uuid.UUID, list[PathNodeOut]] = {}
        for lesson in lessons:
            prog = progress_map.get(lesson.id)
            node = PathNodeOut(
                lesson_id=lesson.id,
                title=lesson.title,
                skill=lesson.skill,
                is_checkpoint=lesson.is_checkpoint,
                state=states.get(lesson.id, LessonState.locked),
                stars=prog.stars if prog else 0,
                best_score=prog.best_score if prog else 0,
            )
            grouped.setdefault(lesson.module_id, []).append(node)

        path_modules = [
            PathModuleOut(
                module_id=mid,
                title=module_titles.get(mid, ("", 0))[0],
                order_index=module_titles.get(mid, ("", 0))[1],
                lessons=nodes,
            )
            for mid, nodes in grouped.items()
        ]
        path_modules.sort(key=lambda m: m.order_index)

        return LearningPathOut(
            course_id=course.id,
            course_title=course.title,
            modules=path_modules,
            completed_count=len(completed_ids),
            total_count=len(lessons),
        )

    async def _ensure_lesson_unlocked(self, user: User, lesson_id: uuid.UUID) -> None:
        course_id = await self.content.course_of_lesson(lesson_id)
        ordered = [lesson.id for lesson in await self.content.ordered_published_lessons(course_id)]
        completed_ids = await self.repo.completed_lesson_ids(user.id)
        states = compute_states(ordered, completed_ids)
        if states.get(lesson_id, LessonState.locked) == LessonState.locked:
            raise LessonLockedError("Bu dars hali ochilmagan")

    async def get_lesson_for_student(self, user: User, lesson_id: uuid.UUID) -> Lesson:
        """Ochilish tekshiruvi bilan dars kontentini qaytaradi."""
        await self._ensure_lesson_unlocked(user, lesson_id)
        return await self.content.get_lesson_detail(lesson_id)

    # ── O'yinli bo'lim natijasi ──
    async def complete_game(
        self, user: User, section_id: uuid.UUID, score_percent: int
    ) -> ProgressionResult:
        """O'yin tugadi — ball progressga yoziladi (test bilan bir xil qoidalar).

        O'yin balli klientda hisoblanadi (arkada mashqi, past-stavka faoliyat);
        yakuniy nazorat baribir server tomonda baholanadigan checkpoint testlarda.
        """
        section = await self.content.get_section(section_id)
        if section.type != SectionType.game:
            raise ValidationError("Bu bo'lim o'yin emas")
        await self._ensure_lesson_unlocked(user, section.lesson_id)
        return await self.on_activity_completed(
            user, section.lesson_id, score_percent, activity_type="game"
        )

    # ── Faoliyat tugadi (testing/vocab chaqiradi) ──
    async def on_activity_completed(
        self,
        user: User,
        lesson_id: uuid.UUID,
        score_percent: int,
        activity_type: str = "lesson_exercise",
    ) -> ProgressionResult:
        lesson = await self.content.get_lesson(lesson_id)
        passed = score_percent >= lesson.pass_threshold
        stars = stars_for_score(score_percent, lesson.pass_threshold)

        prog = await self.repo.get_progress(user.id, lesson_id)
        if prog is None:
            # DB default'lar faqat flush'da qo'llanadi — flush'gача mutatsiya uchun
            # boshlang'ich qiymatlarni aniq beramiz.
            prog = UserLessonProgress(
                user_id=user.id,
                lesson_id=lesson_id,
                status=LessonState.unlocked,
                attempts_count=0,
                best_score=0,
                stars=0,
            )
            self.repo.upsert_progress(prog)

        prog.attempts_count += 1
        prog.best_score = max(prog.best_score, score_percent)

        newly_completed = False
        if passed:
            if prog.status != LessonState.completed:
                newly_completed = True
                prog.completed_at = self.clock.now()
            prog.status = LessonState.completed
            prog.stars = max(prog.stars, stars)
        await self.repo.flush()

        # ── XP + streak (kunlik hisob) ──
        today = self.clock.today()
        if user.last_active_date != today:
            user.xp_today = 0
        streak = update_streak(user.last_active_date, today, user.streak_days)
        user.streak_days = streak.new_streak
        user.last_active_date = today

        xp_gained = (lesson.xp_reward + stars * 2) if newly_completed else 0
        user.xp_total += xp_gained
        user.xp_today += xp_gained

        # ── Keyingi darsni ochish ──
        unlocked_id: uuid.UUID | None = None
        if newly_completed:
            course_id = await self.content.course_of_lesson(lesson_id)
            ordered = [
                lesson.id for lesson in await self.content.ordered_published_lessons(course_id)
            ]
            completed_ids = await self.repo.completed_lesson_ids(user.id)
            candidate = next_lesson_to_unlock(ordered, completed_ids, lesson_id)
            if candidate is not None and candidate not in completed_ids:
                unlocked_id = candidate

        # ── Nishonlar ──
        completed_ids_now = await self.repo.completed_lesson_ids(user.id)
        ctx = BadgeContext(
            total_completed=len(completed_ids_now),
            streak_days=user.streak_days,
            xp_total=user.xp_total,
        )
        owned = {b.code for b in await self.repo.list_user_badges(user.id)}
        new_badges: list[BadgeOut] = []
        for rule in newly_earned(ctx, owned):
            badge = await self.repo.get_badge_by_code(rule.code)
            if badge is not None and not await self.repo.user_has_badge(user.id, badge.id):
                self.repo.award_badge(user.id, badge.id)
                new_badges.append(BadgeOut.model_validate(badge))
        await self.repo.flush()

        # ── Analitika uchun hodisa ──
        await bus.publish(
            ActivityCompleted(
                user_id=user.id,
                lesson_id=lesson_id,
                activity_type=activity_type,
                score_percent=score_percent,
                passed=passed,
                occurred_at=self.clock.now(),
                context={
                    "stars": stars,
                    "xp_gained": xp_gained,
                    "lesson_completed": newly_completed,
                    "lesson_title": lesson.title,
                    "streak_days": user.streak_days,
                    "unlocked_lesson_id": str(unlocked_id) if unlocked_id else None,
                    "new_badges": [b.title for b in new_badges],
                },
            )
        )

        return ProgressionResult(
            lesson_completed=newly_completed,
            stars=stars,
            xp_gained=xp_gained,
            xp_total=user.xp_total,
            streak_days=user.streak_days,
            unlocked_lesson_id=unlocked_id,
            new_badges=new_badges,
        )

    # ── Daraja imtihoni yakuni ──
    async def on_level_exam_completed(
        self,
        user: User,
        *,
        level: str,
        score_percent: int,
        passed: bool,
        first_pass: bool,
        unlocked_level: str | None,
        correct_count: int,
        question_count: int,
    ) -> dict:
        """Daraja imtihoni topshirildi — XP/streak yangilanadi va hodisa e'lon qilinadi.

        `testing` moduli chaqiradi (u imtihonning o'zini biladi); bu yerda faqat
        gamifikatsiya va hodisa. Daraja ochilishi urinishlardan hosila bo'lgani uchun
        alohida yozuv saqlanmaydi.
        """
        today = self.clock.today()
        if user.last_active_date != today:
            user.xp_today = 0
        streak = update_streak(user.last_active_date, today, user.streak_days)
        user.streak_days = streak.new_streak
        user.last_active_date = today

        xp_gained = LEVEL_EXAM_XP if first_pass else 0
        user.xp_total += xp_gained
        user.xp_today += xp_gained
        await self.repo.flush()

        result = {
            "level": level,
            "passed": passed,
            "score_percent": score_percent,
            "correct_count": correct_count,
            "question_count": question_count,
            "first_pass": first_pass,
            "unlocked_level": unlocked_level if passed else None,
            "xp_gained": xp_gained,
            "xp_total": user.xp_total,
            "streak_days": user.streak_days,
        }

        await bus.publish(
            ActivityCompleted(
                user_id=user.id,
                lesson_id=None,
                activity_type="level_exam",
                score_percent=score_percent,
                passed=passed,
                occurred_at=self.clock.now(),
                context=dict(result),
            )
        )
        return result

    # ── Placement (darajalash) testi natijasi bo'yicha yo'lni ochish ──
    async def apply_placement(
        self, user: User, course_id: uuid.UUID, score_percent: int
    ) -> int:
        """Darajalash testi baliga qarab kurs yo'lining boshini avtomatik ochadi.

        Birinchi N darsni "tugatilgan" deb belgilaydi (XP bermasdan) — shunda
        keyingi dars ochiladi va kursant noldan boshlamaydi. N ball ulushiga proporsional.
        """
        lessons = await self.content.ordered_published_lessons(course_id)
        if not lessons:
            return 0

        # Ballning 95% gача ulushi — hech qachon butun kursni ochib yubormaymiz
        capped = min(score_percent, 95)
        unlock_count = int(len(lessons) * capped / 100)
        unlock_count = min(unlock_count, len(lessons) - 1)  # oxirgi darsni qoldiramiz

        now = self.clock.now()
        for lesson in lessons[:unlock_count]:
            prog = await self.repo.get_progress(user.id, lesson.id)
            if prog is None:
                prog = UserLessonProgress(
                    user_id=user.id,
                    lesson_id=lesson.id,
                    status=LessonState.completed,
                    attempts_count=0,
                    best_score=score_percent,
                    stars=0,
                    completed_at=now,
                )
                self.repo.upsert_progress(prog)
            elif prog.status != LessonState.completed:
                prog.status = LessonState.completed
                prog.completed_at = now
                prog.best_score = max(prog.best_score, score_percent)
        await self.repo.flush()
        return unlock_count

    # ── Gamifikatsiya ko'rsatkichlari ──
    async def gamification_summary(self, user: User) -> GamificationSummary:
        today = self.clock.today()
        xp_today = user.xp_today if user.last_active_date == today else 0
        badges = await self.repo.list_user_badges(user.id)
        return GamificationSummary(
            xp_total=user.xp_total,
            streak_days=user.streak_days,
            daily_xp_goal=user.daily_xp_goal,
            xp_today=xp_today,
            goal_reached_today=xp_today >= user.daily_xp_goal,
            badges=[BadgeOut.model_validate(b) for b in badges],
        )

    async def leaderboard(self, limit: int = 20) -> list[LeaderboardEntry]:
        rows = await self.repo.leaderboard(limit)
        return [
            LeaderboardEntry(
                user_id=uid, full_name=name, xp_total=xp, streak_days=streak, rank=i + 1
            )
            for i, (uid, name, xp, streak) in enumerate(rows)
        ]
