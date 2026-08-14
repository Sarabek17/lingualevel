"""Daraja imtihoni xizmati — bank, qulflash, kursant holati, o'qituvchi natijalari.

Mijoz qoidasi: darajani (A1) tugatgan kursant 100 savolli imtihon topshiradi;
kamida 60% to'g'ri javob bersa keyingi daraja ochiladi. Qoidalarning sof qismi
`levels.py` da, ma'lumot esa `exam_repository.py` orqali olinadi.
"""

from __future__ import annotations

import uuid
from dataclasses import dataclass, field
from datetime import UTC, datetime

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import (
    ExamNotAvailableError,
    LevelLockedError,
    NotFoundError,
    ValidationError,
)
from app.modules.content.models import Course
from app.modules.content.service import ContentService
from app.modules.path.repository import PathRepository
from app.modules.testing.exam_repository import AttemptRow, ExamRepository
from app.modules.testing.exam_schemas import (
    DEFAULT_DRAW_COUNT,
    AdminLevelRow,
    AttemptAnswerDetail,
    BankPage,
    BankQuestionOut,
    BulkQuestionsOut,
    ExamAttemptDetail,
    ExamAttemptPage,
    ExamAttemptRow,
    ExamConfigIn,
    ExamConfigOut,
    ExamStudentResult,
    StudentExamInfo,
    StudentLevelOut,
)
from app.modules.testing.levels import (
    ExamState,
    accessible_levels,
    bank_is_ready,
    can_start_exam,
    correct_needed,
    exam_state,
    level_state,
    next_level_after,
    sort_levels,
)
from app.modules.testing.models import (
    AUTO_GRADED,
    Question,
    Test,
    TestKind,
    TestQuestion,
)
from app.modules.testing.schemas import QuestionCreate
from app.modules.users.models import CEFRLevel, User, UserRole


@dataclass
class LevelSnapshot:
    """Bitta kursant uchun barcha darajalarning hisoblangan holati."""

    ordered_levels: list[CEFRLevel] = field(default_factory=list)
    courses_by_level: dict[CEFRLevel, list[Course]] = field(default_factory=dict)
    lessons_by_level: dict[CEFRLevel, list[uuid.UUID]] = field(default_factory=dict)
    completed_by_level: dict[CEFRLevel, int] = field(default_factory=dict)
    exams: dict[CEFRLevel, Test] = field(default_factory=dict)
    bank_sizes: dict[uuid.UUID, int] = field(default_factory=dict)
    gating_levels: set[CEFRLevel] = field(default_factory=set)
    passed_levels: set[CEFRLevel] = field(default_factory=set)
    access: dict[CEFRLevel, bool] = field(default_factory=dict)
    blockers: dict[CEFRLevel, CEFRLevel | None] = field(default_factory=dict)
    stats: dict[CEFRLevel, tuple[int, int, bool]] = field(default_factory=dict)

    def is_accessible(self, level: CEFRLevel) -> bool:
        # Kontenti bo'lmagan daraja hisobda yo'q — uni bloklashning ma'nosi yo'q.
        return self.access.get(level, True)


class LevelExamService:
    def __init__(self, db: AsyncSession) -> None:
        self.db = db
        self.repo = ExamRepository(db)
        self.content = ContentService(db)
        self.progress = PathRepository(db)

    # ────────────────────────── Hisob ──────────────────────────
    async def snapshot(self, user: User | None = None) -> LevelSnapshot:
        snap = LevelSnapshot()

        courses = await self.content.list_courses(only_published=True)
        for course in courses:
            snap.courses_by_level.setdefault(course.level, []).append(course)
        snap.lessons_by_level = await self.content.published_lesson_ids_by_level()
        snap.ordered_levels = sort_levels(list(snap.courses_by_level.keys()))

        snap.exams = await self.repo.list_exams()
        snap.bank_sizes = await self.repo.bank_sizes([t.id for t in snap.exams.values()])
        snap.gating_levels = {
            level
            for level, test in snap.exams.items()
            if bank_is_ready(snap.bank_sizes.get(test.id, 0), test.draw_count)
        }

        if user is not None:
            snap.stats = await self.repo.user_exam_stats(user.id)
            snap.passed_levels = {lvl for lvl, (_, _, passed) in snap.stats.items() if passed}
            completed = await self.progress.completed_lesson_ids(user.id)
            for level, lesson_ids in snap.lessons_by_level.items():
                snap.completed_by_level[level] = sum(1 for lid in lesson_ids if lid in completed)

        snap.access = accessible_levels(
            snap.ordered_levels, snap.gating_levels, snap.passed_levels
        )

        blocker: CEFRLevel | None = None
        for level in snap.ordered_levels:
            if not snap.access[level]:
                snap.blockers[level] = blocker
            elif level in snap.gating_levels and level not in snap.passed_levels:
                blocker = level
        return snap

    def _exam_state_for(self, snap: LevelSnapshot, level: CEFRLevel) -> ExamState:
        test = snap.exams.get(level)
        if test is None:
            return ExamState.none
        attempts_used, _best, passed = snap.stats.get(level, (0, 0, False))
        return exam_state(
            accessible=snap.is_accessible(level),
            has_exam=True,
            bank_ready=bank_is_ready(snap.bank_sizes.get(test.id, 0), test.draw_count),
            lessons_total=len(snap.lessons_by_level.get(level, [])),
            lessons_completed=snap.completed_by_level.get(level, 0),
            passed=passed,
            attempts_used=attempts_used,
            max_attempts=test.max_attempts,
        )

    # ────────────────────── Qulflash tekshiruvlari ──────────────────────
    @staticmethod
    def _is_gated(user: User) -> bool:
        """O'qituvchi/admin kontentni ko'rish uchun qulfga tushmaydi."""
        return user.role == UserRole.student

    async def ensure_level_accessible(self, user: User, level: CEFRLevel) -> None:
        if not self._is_gated(user):
            return
        snap = await self.snapshot(user)
        if snap.is_accessible(level):
            return
        blocker = snap.blockers.get(level)
        raise LevelLockedError(
            f"{level.value} darajasi hali ochilmagan — avval "
            f"{blocker.value if blocker else 'oldingi'} daraja imtihonidan o'ting",
            details={
                "level": level.value,
                "required_level": blocker.value if blocker else None,
            },
        )

    async def ensure_course_accessible(self, user: User, course_id: uuid.UUID) -> None:
        if not self._is_gated(user):
            return
        course = await self.content.get_course(course_id)
        await self.ensure_level_accessible(user, course.level)

    async def ensure_lesson_accessible(self, user: User, lesson_id: uuid.UUID) -> None:
        if not self._is_gated(user):
            return
        await self.ensure_level_accessible(user, await self.content.level_of_lesson(lesson_id))

    # ────────────────────────── Kursant ──────────────────────────
    async def student_levels(self, user: User) -> list[StudentLevelOut]:
        snap = await self.snapshot(user)
        out: list[StudentLevelOut] = []
        for level in snap.ordered_levels:
            test = snap.exams.get(level)
            state = self._exam_state_for(snap, level)
            attempts_used, best, passed = snap.stats.get(level, (0, 0, False))
            accessible = snap.is_accessible(level) or not self._is_gated(user)

            exam_info = None
            if test is not None:
                exam_info = StudentExamInfo(
                    test_id=test.id,
                    title=test.title,
                    state=state,
                    draw_count=test.draw_count or DEFAULT_DRAW_COUNT,
                    pass_threshold=test.pass_threshold,
                    correct_needed=correct_needed(
                        test.draw_count or DEFAULT_DRAW_COUNT, test.pass_threshold
                    ),
                    time_limit_seconds=test.time_limit_seconds,
                    max_attempts=test.max_attempts,
                    attempts_used=attempts_used,
                    best_score=best,
                    passed=passed,
                )
            out.append(
                StudentLevelOut(
                    level=level,
                    state=level_state(accessible=accessible, passed=passed, exam=state),
                    accessible=accessible,
                    course_ids=[c.id for c in snap.courses_by_level.get(level, [])],
                    lessons_total=len(snap.lessons_by_level.get(level, [])),
                    lessons_completed=snap.completed_by_level.get(level, 0),
                    exam=exam_info,
                    blocked_by_level=snap.blockers.get(level),
                )
            )
        return out

    async def ensure_can_start(self, user: User, level: CEFRLevel) -> Test:
        """Imtihonni boshlash shartlarini tekshiradi va testni qaytaradi."""
        snap = await self.snapshot(user)
        test = snap.exams.get(level)
        if test is None:
            raise NotFoundError(f"{level.value} darajasi uchun imtihon sozlanmagan")

        if not self._is_gated(user):
            return test  # o'qituvchi/admin imtihonni ko'rib chiqishi mumkin

        state = self._exam_state_for(snap, level)
        if can_start_exam(state):
            return test

        lessons_total = len(snap.lessons_by_level.get(level, []))
        lessons_done = snap.completed_by_level.get(level, 0)
        messages = {
            ExamState.locked: "Bu daraja hali ochilmagan",
            ExamState.not_ready: "Imtihon hali tayyor emas — o'qituvchi savollarni to'ldirmoqda",
            ExamState.lessons_incomplete: (
                f"Avval darajaning barcha darslarini tugating ({lessons_done}/{lessons_total})"
            ),
            ExamState.attempts_exhausted: "Imtihon urinishlari tugadi",
        }
        raise ExamNotAvailableError(
            messages.get(state, "Imtihonni hozir boshlab bo'lmaydi"),
            details={
                "reason": state.value,
                "level": level.value,
                "lessons_total": lessons_total,
                "lessons_completed": lessons_done,
                "bank_size": snap.bank_sizes.get(test.id, 0),
                "draw_count": test.draw_count,
            },
        )

    async def unlocked_level_after(self, level: CEFRLevel) -> CEFRLevel | None:
        """Imtihondan o'tilganda ochiladigan keyingi daraja (kontenti bor)."""
        snap = await self.snapshot()
        return next_level_after(level, snap.ordered_levels)

    # ────────────────────── O'qituvchi: sozlamalar ──────────────────────
    async def get_exam(self, level: CEFRLevel) -> Test | None:
        return await self.repo.get_exam(level)

    async def upsert_exam(self, level: CEFRLevel, data: ExamConfigIn) -> ExamConfigOut:
        test = await self.repo.get_exam(level)
        title = data.title or f"{level.value} daraja imtihoni"
        if test is None:
            test = Test(
                title=title,
                kind=TestKind.final,
                level=level,
                lesson_id=None,
                pass_threshold=data.pass_threshold,
                draw_count=data.draw_count,
                time_limit_seconds=data.time_limit_seconds,
                max_attempts=data.max_attempts,
                shuffle_questions=data.shuffle_questions,
            )
            self.repo.add(test)
        else:
            test.title = title
            test.pass_threshold = data.pass_threshold
            test.draw_count = data.draw_count
            test.time_limit_seconds = data.time_limit_seconds
            test.max_attempts = data.max_attempts
            test.shuffle_questions = data.shuffle_questions
        await self.repo.flush()
        return await self._config_out(test)

    async def _config_out(self, test: Test) -> ExamConfigOut:
        bank = await self.repo.bank_size(test.id)
        draw = test.draw_count or DEFAULT_DRAW_COUNT
        return ExamConfigOut(
            test_id=test.id,
            level=test.level,
            title=test.title,
            pass_threshold=test.pass_threshold,
            draw_count=draw,
            time_limit_seconds=test.time_limit_seconds,
            max_attempts=test.max_attempts,
            shuffle_questions=test.shuffle_questions,
            bank_size=bank,
            bank_ready=bank_is_ready(bank, draw),
            audio_questions=await self.repo.bank_audio_count(test.id),
            type_counts=await self.repo.bank_type_counts(test.id),
            correct_needed=correct_needed(draw, test.pass_threshold),
        )

    async def delete_exam(self, level: CEFRLevel) -> None:
        """Imtihonni va uning savol bankini olib tashlaydi — daraja qulfi ham o'chadi.

        Hammasi soft-delete: topshirilgan urinishlar va ulardagi savol matnlari
        o'qituvchi uchun ko'rinib turaveradi (natijalar tarixi buzilmaydi).
        """
        test = await self._require_exam(level)
        now = datetime.now(UTC)
        for question in await self.repo.list_bank_questions(test.id, 0, 10_000):
            question.deleted_at = now
        test.deleted_at = now
        await self.repo.flush()

    async def admin_levels(self) -> list[AdminLevelRow]:
        snap = await self.snapshot()
        rows: list[AdminLevelRow] = []
        # Kontenti bo'lmasa ham imtihoni bor darajalar ro'yxatdan tushib qolmasin
        levels = sort_levels(list(snap.courses_by_level.keys()) + list(snap.exams.keys()))
        for level in levels:
            test = snap.exams.get(level)
            config = await self._config_out(test) if test is not None else None
            attempted = passed = 0
            if test is not None:
                rows_for_test = await self.repo.attempt_rows(test.id)
                attempted = len({r.user_id for r in rows_for_test})
                passed = len({r.user_id for r in rows_for_test if r.passed})
            rows.append(
                AdminLevelRow(
                    level=level,
                    course_count=len(snap.courses_by_level.get(level, [])),
                    lesson_count=len(snap.lessons_by_level.get(level, [])),
                    exam=config,
                    students_attempted=attempted,
                    students_passed=passed,
                )
            )
        return rows

    # ────────────────────── O'qituvchi: savol banki ──────────────────────
    async def _require_exam(self, level: CEFRLevel) -> Test:
        test = await self.repo.get_exam(level)
        if test is None:
            raise NotFoundError(
                f"{level.value} darajasi uchun imtihon sozlanmagan — avval imtihonni yarating"
            )
        return test

    @staticmethod
    def _validate_question(data: QuestionCreate) -> str | None:
        """Bank savolini tekshiradi; xato bo'lsa sababni qaytaradi."""
        if data.type not in AUTO_GRADED:
            return (
                f"«{data.prompt[:40]}» — daraja imtihoniga faqat avtomatik baholanadigan "
                f"savollar qo'shiladi ({data.type.value} qo'shilmadi)"
            )
        if not data.payload:
            return f"«{data.prompt[:40]}» — javob varianti berilmagan"
        return None

    async def add_question(self, level: CEFRLevel, data: QuestionCreate) -> BankQuestionOut:
        test = await self._require_exam(level)
        problem = self._validate_question(data)
        if problem:
            raise ValidationError(problem)
        question = Question(**data.model_dump())
        self.repo.add(question)
        await self.repo.flush()
        order = await self.repo.bank_size(test.id)
        self.repo.add(
            TestQuestion(test_id=test.id, question_id=question.id, order_index=order + 1)
        )
        await self.repo.flush()
        return BankQuestionOut.model_validate(question)

    async def add_questions_bulk(
        self, level: CEFRLevel, items: list[QuestionCreate]
    ) -> BulkQuestionsOut:
        test = await self._require_exam(level)
        order = await self.repo.bank_size(test.id)
        skipped: list[str] = []
        created = 0
        for data in items:
            problem = self._validate_question(data)
            if problem:
                skipped.append(problem)
                continue
            question = Question(**data.model_dump())
            self.repo.add(question)
            await self.repo.flush()
            order += 1
            self.repo.add(
                TestQuestion(test_id=test.id, question_id=question.id, order_index=order)
            )
            created += 1
        await self.repo.flush()
        bank = await self.repo.bank_size(test.id)
        return BulkQuestionsOut(
            created=created,
            bank_size=bank,
            bank_ready=bank_is_ready(bank, test.draw_count or DEFAULT_DRAW_COUNT),
            skipped=skipped,
        )

    async def list_bank(self, level: CEFRLevel, page: int, size: int) -> BankPage:
        test = await self._require_exam(level)
        total = await self.repo.bank_size(test.id)
        items = await self.repo.list_bank_questions(test.id, (page - 1) * size, size)
        return BankPage(
            items=[BankQuestionOut.model_validate(q) for q in items],
            total=total,
            page=page,
            size=size,
        )

    async def remove_question(self, level: CEFRLevel, question_id: uuid.UUID) -> None:
        test = await self._require_exam(level)
        link = await self.repo.get_test_question_link(test.id, question_id)
        if link is None:
            raise NotFoundError("Savol bu imtihon bankida topilmadi")
        await self.repo.delete(link)
        question = await self.db.get(Question, question_id)
        if question is not None:
            question.deleted_at = datetime.now(UTC)
        await self.repo.flush()

    # ────────────────────── O'qituvchi: natijalar ──────────────────────
    async def results(self, level: CEFRLevel) -> list[ExamStudentResult]:
        test = await self._require_exam(level)
        rows = await self.repo.attempt_rows(test.id)
        by_student: dict[uuid.UUID, list[AttemptRow]] = {}
        for row in rows:
            by_student.setdefault(row.user_id, []).append(row)

        results: list[ExamStudentResult] = []
        for user_id, attempts in by_student.items():
            best = max(attempts, key=lambda r: r.score_percent)
            results.append(
                ExamStudentResult(
                    user_id=user_id,
                    full_name=attempts[0].full_name,
                    username=attempts[0].username,
                    attempts=len(attempts),
                    best_score=best.score_percent,
                    correct_best=best.correct_count,
                    passed=any(r.passed for r in attempts),
                    last_attempt_at=max(r.created_at for r in attempts),
                )
            )
        results.sort(key=lambda r: (not r.passed, -r.best_score, r.full_name))
        return results

    async def attempts_page(self, level: CEFRLevel, page: int, size: int) -> ExamAttemptPage:
        test = await self._require_exam(level)
        rows = await self.repo.attempt_rows(test.id)
        start = (page - 1) * size
        return ExamAttemptPage(
            items=[
                ExamAttemptRow(
                    attempt_id=r.attempt_id,
                    user_id=r.user_id,
                    full_name=r.full_name,
                    username=r.username,
                    score_percent=r.score_percent,
                    correct_count=r.correct_count,
                    question_count=r.question_count,
                    passed=r.passed,
                    status=r.status,
                    created_at=r.created_at,
                )
                for r in rows[start : start + size]
            ],
            total=len(rows),
            page=page,
            size=size,
        )

    async def attempt_detail(self, attempt_id: uuid.UUID) -> ExamAttemptDetail:
        found = await self.repo.get_attempt_full(attempt_id)
        if found is None:
            raise NotFoundError("Urinish topilmadi")
        attempt, student, test = found
        pairs = await self.repo.answers_with_questions(attempt_id)
        # Savollar kursantga tushgan tartibda ko'rsatiladi
        order = {uuid.UUID(qid): i for i, qid in enumerate(attempt.question_ids or [])}
        pairs.sort(key=lambda p: order.get(p[1].id, 10_000))

        answers = [
            AttemptAnswerDetail(
                question_id=question.id,
                type=question.type,
                prompt=question.prompt,
                media_id=question.media_id,
                topic_tag=question.topic_tag,
                response=answer.response or {},
                correct_payload=question.payload or {},
                is_correct=answer.is_correct,
                points_awarded=answer.points_awarded,
                max_points=answer.max_points,
            )
            for answer, question in pairs
        ]
        return ExamAttemptDetail(
            attempt_id=attempt.id,
            level=test.level,
            title=test.title,
            user_id=student.id,
            full_name=student.full_name,
            username=student.username,
            score_percent=attempt.score_percent,
            passed=attempt.passed,
            pass_threshold=test.pass_threshold,
            correct_count=sum(1 for a in answers if a.is_correct),
            question_count=len(answers),
            created_at=attempt.created_at,
            answers=answers,
        )
