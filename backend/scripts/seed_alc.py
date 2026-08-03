"""ALC (American Language Course) kitoblaridan to'liq kurs kontentini import qiladi.

Manba: scripts/alc_content/bookNN/lessonN.json (tayyor strukturali darslar) va
ALC_MEDIA_DIR (audio mp3 fayllar). Har kitob = 1 modul, darajalar bo'yicha 5 kurs:
A1 (Books 1-6), A2 (7-12), B1 (13-18), B2 (19-24), C1 (25-30).

Idempotent: mavjud modul (kitob) o'tkazib yuboriladi.

Ishga tushirish:  python -m scripts.seed_alc [--books 1-30] [--validate-only]
"""

from __future__ import annotations

import argparse
import asyncio
import json
import os
import re
from datetime import UTC, datetime
from pathlib import Path

from sqlalchemy import select, update

from app.core.db import session_scope
from app.models_registry import metadata  # noqa: F401 — barcha jadvallar (FK) ro'yxatda
from app.modules.content.models import (
    Course,
    CourseModule,
    Lesson,
    PublishStatus,
    SectionType,
    SkillType,
)
from app.modules.content.schemas import CourseIn, LessonIn, ModuleIn, SectionIn
from app.modules.content.service import ContentService
from app.modules.media.models import MediaFile, MediaKind
from app.modules.media.service import MediaService
from app.modules.testing.models import QuestionType, TestKind
from app.modules.testing.schemas import QuestionCreate, TestCreate
from app.modules.testing.service import TestingService
from app.modules.users.models import CEFRLevel
from app.modules.vocab.models import VocabSet
from app.modules.vocab.schemas import VocabSetIn, VocabWordIn
from app.modules.vocab.service import VocabService

CONTENT_DIR = Path(__file__).resolve().parent / "alc_content"
MEDIA_DIR = Path(os.environ.get("ALC_MEDIA_DIR", "/app/alc_media"))

LEVEL_OF_BOOK = {  # kitob raqami -> CEFR daraja (klient bergan taqsimot)
    **dict.fromkeys(range(1, 7), CEFRLevel.a1),
    **dict.fromkeys(range(7, 13), CEFRLevel.a2),
    **dict.fromkeys(range(13, 19), CEFRLevel.b1),
    **dict.fromkeys(range(19, 25), CEFRLevel.b2),
    **dict.fromkeys(range(25, 31), CEFRLevel.c1),
}
COURSE_META = {
    CEFRLevel.a1: (
        "ALC A1 - Boshlang'ich (Books 1-6)",
        "American Language Course, Level I. Salomlashuvdan kundalik mavzulargacha.",
        1,
    ),
    CEFRLevel.a2: (
        "ALC A2 - Elementary (Books 7-12)",
        "American Language Course, Level II. Kundalik va xizmat mavzulari.",
        2,
    ),
    CEFRLevel.b1: (
        "ALC B1 - Intermediate (Books 13-18)",
        "American Language Course, Level III. Mustaqil muloqot darajasi.",
        3,
    ),
    CEFRLevel.b2: (
        "ALC B2 - Upper-Intermediate (Books 19-24)",
        "American Language Course, Level IV. Murakkab matn va muloqot.",
        4,
    ),
    CEFRLevel.c1: (
        "ALC C1 - Advanced (Books 25-30)",
        "American Language Course, Level V. Erkin va professional daraja.",
        5,
    ),
}

GAME_TYPES = {
    "word_match", "flip_memory", "word_scramble", "sentence_builder",
    "quiz_rush", "hangman", "crossword",
}
QUESTION_TYPES = {"mcq_single", "mcq_multi", "true_false", "gap_fill", "matching", "ordering"}
SECTION_TYPES = {"text", "audio", "image", "game", "writing", "speaking"}


# ── Validatsiya ──────────────────────────────────────────────────────────────
def _check_question(q: dict, where: str, errors: list[str]) -> None:
    qt = q.get("type")
    if qt not in QUESTION_TYPES:
        errors.append(f"{where}: notanish savol turi {qt!r}")
        return
    if not q.get("prompt"):
        errors.append(f"{where}: prompt bo'sh")
    p = q.get("payload") or {}
    if qt in ("mcq_single", "mcq_multi"):
        opts = p.get("options") or []
        ids = {o.get("id") for o in opts}
        correct = p.get("correct_option_ids") or []
        if len(opts) < 2 or not correct or not set(correct) <= ids:
            errors.append(f"{where}: mcq payload nato'g'ri")
    elif qt == "true_false":
        if not isinstance(p.get("answer"), bool):
            errors.append(f"{where}: true_false answer bool emas")
    elif qt == "gap_fill":
        blanks = p.get("blanks") or []
        if not p.get("text_template") or not blanks or any(not b.get("accepted") for b in blanks):
            errors.append(f"{where}: gap_fill payload nato'g'ri")
    elif qt == "matching":
        pairs = p.get("pairs") or []
        if len(pairs) < 2 or any(not pr.get("left") or not pr.get("right") for pr in pairs):
            errors.append(f"{where}: matching payload nato'g'ri")
    elif qt == "ordering":
        items = p.get("items") or []
        order = p.get("correct_order") or []
        if len(items) < 2 or sorted(i.get("id") for i in items) != sorted(order):
            errors.append(f"{where}: ordering items/correct_order mos emas")


def _check_section(s: dict, where: str, errors: list[str], warnings: list[str]) -> None:
    st = s.get("type")
    if st not in SECTION_TYPES:
        errors.append(f"{where}: notanish bo'lim turi {st!r}")
        return
    if st == "text" and not (s.get("md") or "").strip():
        errors.append(f"{where}: text bo'lim bo'sh")
    if st == "audio":
        f = s.get("file") or ""
        if not f:
            errors.append(f"{where}: audio fayl nomi yo'q")
        elif MEDIA_DIR.is_dir() and not (MEDIA_DIR / f).exists():
            warnings.append(f"{where}: audio topilmadi: {f!r} (bo'lim o'tkazib yuboriladi)")
    if st == "game":
        gt = s.get("game_type")
        if gt not in GAME_TYPES:
            errors.append(f"{where}: notanish o'yin turi {gt!r}")
        elif gt == "sentence_builder":
            if len(s.get("sentences") or []) < 2:
                errors.append(f"{where}: sentence_builder gaplar kam")
        else:
            pairs = s.get("pairs") or []
            if len(pairs) < 4 or any(not p.get("en") or not p.get("uz") for p in pairs):
                errors.append(f"{where}: o'yin uchun juftlar kam/nato'g'ri")
            elif gt == "crossword":
                ok = [p for p in pairs if re.fullmatch(r"[A-Za-z]{3,12}", p["en"])]
                if len(ok) < 4:
                    errors.append(f"{where}: crossword uchun mos (3-12 harfli) so'zlar kam")
    if st in ("writing", "speaking") and not (s.get("prompt") or "").strip():
        errors.append(f"{where}: {st} prompt bo'sh")


def load_and_validate(books: set[int]) -> tuple[dict[int, list[dict]], list[str], list[str]]:
    data: dict[int, list[dict]] = {}
    errors: list[str] = []
    warnings: list[str] = []
    if not MEDIA_DIR.is_dir():
        warnings.append(
            f"AUDIO PAPKASI YO'Q: {MEDIA_DIR} - barcha audio bo'limlar tashlab ketiladi. "
            "ALC_MEDIA_DIR ni to'g'ri ko'rsating."
        )
    for book in sorted(books):
        bdir = CONTENT_DIR / f"book{book:02d}"
        if not bdir.is_dir():
            warnings.append(f"book{book:02d}: kontent papkasi yo'q — o'tkazib yuboriladi")
            continue
        lessons = []
        for f in sorted(bdir.glob("lesson*.json")):
            where = f"{f.parent.name}/{f.name}"
            try:
                d = json.loads(f.read_text(encoding="utf-8-sig"))
            except Exception as exc:  # noqa: BLE001
                errors.append(f"{where}: JSON o'qilmadi: {exc}")
                continue
            for key in ("book", "lesson", "title", "sections", "questions"):
                if key not in d:
                    errors.append(f"{where}: {key!r} maydoni yo'q")
            if d.get("skill") not in {s.value for s in SkillType}:
                errors.append(f"{where}: skill nato'g'ri: {d.get('skill')!r}")
            for i, s in enumerate(d.get("sections") or []):
                _check_section(s, f"{where} section[{i}]", errors, warnings)
            qs = d.get("questions") or []
            if len(qs) < 4:
                warnings.append(f"{where}: savollar kam ({len(qs)})")
            for i, q in enumerate(qs):
                _check_question(q, f"{where} question[{i}]", errors)
            for i, w in enumerate(d.get("vocab") or []):
                if not w.get("term") or not w.get("translation"):
                    errors.append(f"{where} vocab[{i}]: term/translation bo'sh")
            lessons.append(d)
        if lessons:
            data[book] = lessons
    return data, errors, warnings


# ── Import ───────────────────────────────────────────────────────────────────
async def _get_or_create_course(content: ContentService, db, level: CEFRLevel) -> Course:
    title, desc, order = COURSE_META[level]
    course = await db.scalar(
        select(Course).where(Course.title == title, Course.deleted_at.is_(None))
    )
    if course is None:
        course = await content.create_course(
            CourseIn(title=title, description=desc, level=level, order_index=order)
        )
        await content.set_course_status(course.id, PublishStatus.published)
    return course


async def _soft_delete_module(db, module: CourseModule) -> None:
    """Modulni va uning darslarini soft-delete qiladi (--replace uchun)."""
    now = datetime.now(UTC)
    await db.execute(
        update(Lesson).where(Lesson.module_id == module.id).values(deleted_at=now)
    )
    module.deleted_at = now
    await db.flush()


async def _resolve_audio(media: MediaService, db, filename: str) -> MediaFile | None:
    existing = await db.scalar(
        select(MediaFile).where(
            MediaFile.original_name == filename, MediaFile.kind == MediaKind.audio
        )
    )
    if existing is not None:
        return existing
    path = MEDIA_DIR / filename
    if not path.exists():
        return None
    return await media.save_upload(
        data=path.read_bytes(),
        original_name=filename,
        declared_content_type="audio/mpeg",
        uploaded_by=None,
    )


def _game_payload(s: dict) -> dict:
    if s["game_type"] == "sentence_builder":
        data = {"sentences": s["sentences"]}
    else:
        data = {"pairs": [{"en": p["en"], "uz": p["uz"]} for p in s["pairs"]]}
    return {"game_type": s["game_type"], "data": data, "config": s.get("config") or {}}


async def _import_lesson(db, content: ContentService, testing: TestingService,
                         media: MediaService, module_id, d: dict) -> tuple[int, int]:
    lesson = await content.create_lesson(
        module_id,
        LessonIn(
            title=d["title"],
            skill=SkillType(d["skill"]),
            order_index=int(d["lesson"]),
            is_checkpoint=bool(d.get("is_checkpoint")),
            pass_threshold=int(d.get("pass_threshold", 60)),
            xp_reward=int(d.get("xp_reward", 15)),
        ),
    )
    order = 0
    skipped_audio = 0
    intro = f"# {d['title']}\n\n"
    if d.get("title_uz"):
        intro += f"*{d['title_uz']}* - ALC Book {d['book']}, Lesson {d['lesson']}\n"
    await content.add_section(
        lesson.id, SectionIn(type=SectionType.text, order_index=(order := order + 1), body=intro)
    )
    for s in d["sections"]:
        st = s["type"]
        if st == "text":
            sec = SectionIn(type=SectionType.text, order_index=order + 1, body=s["md"])
        elif st == "audio":
            mf = await _resolve_audio(media, db, s["file"])
            if mf is None:
                skipped_audio += 1
                continue
            sec = SectionIn(
                type=SectionType.audio, order_index=order + 1,
                body=s.get("title") or "", media_id=mf.id, transcript=s.get("transcript"),
            )
        elif st == "game":
            sec = SectionIn(type=SectionType.game, order_index=order + 1, payload=_game_payload(s))
        elif st == "writing":
            sec = SectionIn(type=SectionType.writing, order_index=order + 1, body=s["prompt"])
        elif st == "speaking":
            sec = SectionIn(
                type=SectionType.speaking, order_index=order + 1,
                body=s["prompt"], transcript=s.get("reference"),
            )
        else:  # image — hozircha qo'llab-quvvatlanmaydi (media tayyorlanmagan)
            continue
        await content.add_section(lesson.id, sec)
        order += 1

    questions = []
    for q in d["questions"]:
        questions.append(
            await testing.create_question(
                QuestionCreate(
                    type=QuestionType(q["type"]),
                    prompt=q["prompt"],
                    payload=q["payload"],
                    points=int(q.get("points", 1)),
                    explanation=q.get("explanation"),
                    topic_tag=q.get("topic_tag"),
                )
            )
        )
    kind = TestKind.checkpoint if d.get("is_checkpoint") else TestKind.lesson_exercise
    test = await testing.create_test(
        TestCreate(
            title=f"{d['title']} - test",
            kind=kind,
            lesson_id=lesson.id,
            pass_threshold=int(d.get("pass_threshold", 60)),
            shuffle_questions=True,
        )
    )
    await testing.attach_questions(test.id, [q.id for q in questions])
    await content.set_lesson_status(lesson.id, PublishStatus.published)
    return len(questions), skipped_audio


async def _import_book_vocab(db, level: CEFRLevel, book: int, lessons: list[dict]) -> int:
    title = f"ALC Book {book} so'zlari"
    existing = await db.scalar(
        select(VocabSet).where(VocabSet.title == title, VocabSet.deleted_at.is_(None))
    )
    if existing is not None:
        return 0
    vocab = VocabService(db)
    vset = await vocab.create_set(
        VocabSetIn(title=title, description=f"{COURSE_META[level][0]} - Book {book}")
    )
    seen: set[str] = set()
    count = 0
    for d in lessons:
        for w in d.get("vocab") or []:
            term = w["term"].strip()
            if term.lower() in seen:
                continue
            seen.add(term.lower())
            await vocab.add_word(
                vset.id,
                VocabWordIn(
                    term=term[:120],
                    translation=w["translation"].strip()[:200],
                    transcription=(w.get("transcription") or "").strip() or None,
                    example=(w.get("example") or "").strip() or None,
                ),
            )
            count += 1
    return count


async def run(books: set[int], validate_only: bool, replace: bool = False) -> None:
    data, errors, warnings = load_and_validate(books)
    for w in warnings:
        print("[WARN]", w)
    if errors:
        for e in errors:
            print("[XATO]", e)
        raise SystemExit(f"Validatsiya: {len(errors)} ta xato - import bekor qilindi")
    total_lessons = sum(len(v) for v in data.values())
    print(f"[OK] Validatsiya: {len(data)} kitob, {total_lessons} dars tayyor")
    if validate_only:
        return

    async with session_scope() as db:
        content = ContentService(db)
        testing = TestingService(db)
        media = MediaService(db)
        for book, lessons in sorted(data.items()):
            level = LEVEL_OF_BOOK[book]
            course = await _get_or_create_course(content, db, level)
            mod_title = f"Book {book}"
            existing = await db.scalar(
                select(CourseModule).where(
                    CourseModule.course_id == course.id,
                    CourseModule.title == mod_title,
                    CourseModule.deleted_at.is_(None),
                )
            )
            if existing is not None:
                if not replace:
                    print(f"[INFO] {mod_title} allaqachon mavjud - o'tkazib yuborildi")
                    continue
                await _soft_delete_module(db, existing)
                print(f"[INFO] {mod_title} eski nusxasi o'chirildi (--replace)")
            first_titles = ", ".join(d["title"] for d in lessons[:4])
            module = await content.create_module(
                course.id,
                ModuleIn(
                    title=mod_title,
                    description=first_titles,
                    order_index=(book - 1) % 6 + 1,
                ),
            )
            nq = na = 0
            for d in sorted(lessons, key=lambda x: x["lesson"]):
                q, sk = await _import_lesson(db, content, testing, media, module.id, d)
                nq += q
                na += sk
            await content.set_module_status(module.id, PublishStatus.published)
            nw = await _import_book_vocab(db, level, book, lessons)
            note = f", {na} audio topilmadi" if na else ""
            print(f"[OK] {mod_title}: {len(lessons)} dars, {nq} savol, {nw} so'z{note}")
    print("[OK] ALC import yakunlandi")


def _parse_books(spec: str) -> set[int]:
    out: set[int] = set()
    for part in spec.split(","):
        part = part.strip()
        if "-" in part:
            a, b = part.split("-", 1)
            out.update(range(int(a), int(b) + 1))
        elif part:
            out.add(int(part))
    return {b for b in out if 1 <= b <= 30}


if __name__ == "__main__":
    parser = argparse.ArgumentParser()
    parser.add_argument("--books", default="1-30")
    parser.add_argument("--validate-only", action="store_true")
    parser.add_argument(
        "--replace", action="store_true", help="mavjud kitob modulini o'chirib qayta yozadi"
    )
    args = parser.parse_args()
    asyncio.run(run(_parse_books(args.books), args.validate_only, args.replace))
