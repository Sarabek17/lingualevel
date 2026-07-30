"""Demo kontent yaratadi — klient darhol ishlaydigan ilovani ko'rishi uchun.

Kurs → modul → darslar (matn bo'limlari + har xil turdagi savolli testlar) + lug'at to'plami.
Idempotent: demo kurs allaqachon bo'lsa, qayta yaratmaydi.

Ishga tushirish:  python -m scripts.seed_demo
"""

from __future__ import annotations

import asyncio

from sqlalchemy import select

from app.core.db import session_scope
from app.models_registry import metadata  # noqa: F401 — barcha jadvallarni ro'yxatga oladi (FK)
from app.modules.content.models import Course, PublishStatus, SectionType, SkillType
from app.modules.content.schemas import CourseIn, LessonIn, ModuleIn, SectionIn
from app.modules.content.service import ContentService
from app.modules.testing.models import QuestionType, TestKind
from app.modules.testing.schemas import QuestionCreate, TestCreate
from app.modules.testing.service import TestingService
from app.modules.users.models import CEFRLevel
from app.modules.vocab.schemas import VocabSetIn, VocabWordIn
from app.modules.vocab.service import VocabService

DEMO_TITLE = "Beginner English (Demo)"


async def _already_seeded(db) -> bool:
    return (
        await db.scalar(select(Course).where(Course.title == DEMO_TITLE))
    ) is not None


GAMES_LESSON_TITLE = "Word Games: Greetings"

# O'yin bo'limlari uchun umumiy manba (so'z juftlari)
_GAME_PAIRS = [
    {"en": "hello", "uz": "salom"},
    {"en": "goodbye", "uz": "xayr"},
    {"en": "please", "uz": "iltimos"},
    {"en": "thank you", "uz": "rahmat"},
    {"en": "name", "uz": "ism"},
    {"en": "morning", "uz": "ertalab"},
    {"en": "friend", "uz": "do'st"},
    {"en": "teacher", "uz": "o'qituvchi"},
]


async def _ensure_games_lesson(db) -> bool:
    """Demo kursga o'yinli darsni qo'shadi (bo'lmasa). True = o'zgarish bo'ldi."""
    from app.modules.content.models import Lesson

    existing = await db.scalar(select(Lesson).where(Lesson.title == GAMES_LESSON_TITLE))
    if existing is not None:
        # Dars bor — krossvord bo'limi yo'q bo'lsa qo'shamiz (idempotent yangilash)
        content = ContentService(db)
        detail = await content.get_lesson_detail(existing.id)
        has_crossword = any(
            s.payload and s.payload.get("game_type") == "crossword" for s in detail.sections
        )
        if has_crossword:
            return False
        await content.add_section(
            existing.id,
            SectionIn(
                type=SectionType.game,
                order_index=len(detail.sections) + 1,
                payload={"game_type": "crossword", "data": {"pairs": _GAME_PAIRS}, "config": {}},
            ),
        )
        return True

    course = await db.scalar(select(Course).where(Course.title == DEMO_TITLE))
    if course is None:
        return False
    content = ContentService(db)
    modules = await content.list_modules(course.id)
    if not modules:
        return False
    module = modules[0]
    lessons = await content.list_lessons(module.id)

    lesson = await content.create_lesson(
        module.id,
        LessonIn(
            title=GAMES_LESSON_TITLE,
            skill=SkillType.vocabulary,
            order_index=len(lessons) + 1,
            pass_threshold=60,
            xp_reward=20,
        ),
    )
    await content.add_section(
        lesson.id,
        SectionIn(
            type=SectionType.text,
            order_index=1,
            body=(
                "<h2>O'yin vaqti!</h2>"
                "<p>Salomlashish so'zlarini o'yinlar bilan mustahkamlang.</p>"
            ),
        ),
    )
    await content.add_section(
        lesson.id,
        SectionIn(
            type=SectionType.game,
            order_index=2,
            payload={"game_type": "word_match", "data": {"pairs": _GAME_PAIRS}, "config": {}},
        ),
    )
    await content.add_section(
        lesson.id,
        SectionIn(
            type=SectionType.game,
            order_index=3,
            payload={
                "game_type": "quiz_rush",
                "data": {"pairs": _GAME_PAIRS},
                "config": {"seconds_per_question": 10},
            },
        ),
    )
    await content.add_section(
        lesson.id,
        SectionIn(
            type=SectionType.game,
            order_index=4,
            payload={"game_type": "crossword", "data": {"pairs": _GAME_PAIRS}, "config": {}},
        ),
    )
    await content.set_lesson_status(lesson.id, PublishStatus.published)
    return True


async def main() -> None:
    async with session_scope() as db:
        if await _already_seeded(db):
            if await _ensure_games_lesson(db):
                print("[OK] O'yinli dars qo'shildi: " + GAMES_LESSON_TITLE)
            else:
                print("[INFO] Demo kontent allaqachon mavjud - o'tkazib yuborildi.")
            return

        content = ContentService(db)
        testing = TestingService(db)

        # ── Kurs ──
        course = await content.create_course(
            CourseIn(
                title=DEMO_TITLE,
                description="Boshlang'ich daraja uchun namunaviy kurs (A1).",
                level=CEFRLevel.a1,
                order_index=1,
            )
        )
        await content.set_course_status(course.id, PublishStatus.published)

        # ── Modul ──
        module = await content.create_module(
            course.id,
            ModuleIn(
                title="Unit 1: Greetings", description="Salomlashish va tanishuv", order_index=1
            ),
        )
        await content.set_module_status(module.id, PublishStatus.published)

        # ── Darslar ──
        lessons_data = [
            ("Hello & Goodbye", SkillType.vocabulary, False),
            ("Introducing Yourself", SkillType.grammar, False),
            ("Numbers 1–10", SkillType.vocabulary, False),
            ("Unit 1 Checkpoint", SkillType.mixed, True),
        ]
        lessons = []
        for i, (title, skill, is_checkpoint) in enumerate(lessons_data, start=1):
            lesson = await content.create_lesson(
                module.id,
                LessonIn(
                    title=title,
                    skill=skill,
                    order_index=i,
                    is_checkpoint=is_checkpoint,
                    pass_threshold=60,
                    xp_reward=15,
                ),
            )
            await content.add_section(
                lesson.id,
                SectionIn(
                    type=SectionType.text,
                    order_index=1,
                    body=f"<h2>{title}</h2><p>Bu {title} darsi. Pastdagi mashqlarni bajaring.</p>",
                ),
            )
            await content.set_lesson_status(lesson.id, PublishStatus.published)
            lessons.append(lesson)

        # ── Har dars uchun har xil turdagi savolli test ──
        for idx, lesson in enumerate(lessons):
            questions = await _make_questions(testing, idx)
            kind = TestKind.checkpoint if lesson.is_checkpoint else TestKind.lesson_exercise
            test = await testing.create_test(
                TestCreate(
                    title=f"{lesson.title} — mashq",
                    kind=kind,
                    lesson_id=lesson.id,
                    pass_threshold=60,
                    shuffle_questions=True,
                )
            )
            await testing.attach_questions(test.id, [q.id for q in questions])

        # ── Lug'at to'plami ──
        vocab = VocabService(db)
        vset = await vocab.create_set(
            VocabSetIn(title="Unit 1 so'zlari", description="Salomlashish so'zlari")
        )
        words = [
            ("hello", "salom", "/həˈloʊ/", "Hello! How are you?"),
            ("goodbye", "xayr", "/ɡʊdˈbaɪ/", "Goodbye, see you tomorrow."),
            ("please", "iltimos", "/pliːz/", "Please sit down."),
            ("thank you", "rahmat", "/θæŋk juː/", "Thank you very much."),
            ("name", "ism", "/neɪm/", "My name is Ali."),
        ]
        for term, tr, ts, ex in words:
            await vocab.add_word(
                vset.id, VocabWordIn(term=term, translation=tr, transcription=ts, example=ex)
            )

        # ── O'yinli dars ──
        await _ensure_games_lesson(db)

    print("[OK] Demo kontent yaratildi: 1 kurs, 1 modul, 5 dars (1 o'yinli), 4 test, 5 so'z.")


async def _make_questions(testing: TestingService, seed: int):
    """Har dars uchun 5 xil turdagi savol (grader formatlariga mos payload)."""
    made = []

    made.append(
        await testing.create_question(
            QuestionCreate(
                type=QuestionType.mcq_single,
                prompt="Choose the correct greeting in the morning:",
                payload={
                    "options": [
                        {"id": "a", "text": "Good morning"},
                        {"id": "b", "text": "Good night"},
                        {"id": "c", "text": "Goodbye"},
                    ],
                    "correct_option_ids": ["a"],
                },
                points=1,
                explanation="Ertalab 'Good morning' ishlatiladi.",
                topic_tag="greetings",
            )
        )
    )
    made.append(
        await testing.create_question(
            QuestionCreate(
                type=QuestionType.true_false,
                prompt="'Hello' is a greeting.",
                payload={"answer": True},
                points=1,
                topic_tag="greetings",
            )
        )
    )
    made.append(
        await testing.create_question(
            QuestionCreate(
                type=QuestionType.gap_fill,
                prompt="Complete: 'My ___ is Ali.'",
                payload={
                    "text_template": "My ___ is Ali.",
                    "blanks": [{"id": 1, "accepted": ["name"], "case_sensitive": False}],
                },
                points=1,
                topic_tag="introductions",
            )
        )
    )
    made.append(
        await testing.create_question(
            QuestionCreate(
                type=QuestionType.matching,
                prompt="Match the word with its translation:",
                payload={
                    "pairs": [
                        {"left": "hello", "right": "salom"},
                        {"left": "goodbye", "right": "xayr"},
                        {"left": "thank you", "right": "rahmat"},
                    ]
                },
                points=1,
                topic_tag="vocabulary",
            )
        )
    )
    made.append(
        await testing.create_question(
            QuestionCreate(
                type=QuestionType.ordering,
                prompt="Put the words in order to make a sentence:",
                payload={
                    "items": [
                        {"id": "w1", "text": "My"},
                        {"id": "w2", "text": "name"},
                        {"id": "w3", "text": "is"},
                        {"id": "w4", "text": "Ali"},
                    ],
                    "correct_order": ["w1", "w2", "w3", "w4"],
                },
                points=1,
                topic_tag="grammar",
            )
        )
    )
    return made


if __name__ == "__main__":
    asyncio.run(main())
