"""Celery AI tasklari — thin: ID oladi, service + provayderlarni bog'laydi.

Har task idempotent (mark_processing status tekshiradi) va xatoda retry qiladi.
"""

from __future__ import annotations

import asyncio
import uuid

import structlog

from app.core.db import session_scope
from app.modules.ai.factory import get_grammar_checker, get_llm, get_stt, get_tts
from app.modules.ai.prompt_loader import render
from app.modules.ai.schemas import (
    GrammarIssue,
    RubricScore,
    SpeakingReport,
    WritingFeedback,
)
from app.modules.ai.scoring import heuristic_speaking, heuristic_writing
from app.worker import celery_app

log = structlog.get_logger(__name__)


# ── Writing ──
@celery_app.task(name="app.modules.ai.tasks.evaluate_writing", bind=True, max_retries=3)
def evaluate_writing(self, submission_id: str) -> None:  # noqa: ANN001
    try:
        asyncio.run(_run_writing(uuid.UUID(submission_id)))
    except Exception as exc:  # noqa: BLE001
        log.exception("evaluate_writing_failed", submission_id=submission_id)
        raise self.retry(exc=exc, countdown=15) from exc


async def _run_writing(submission_id: uuid.UUID) -> None:
    from app.modules.writing.service import WritingService

    async with session_scope() as db:
        sub = await WritingService(db).mark_processing(submission_id)
        if sub is None:
            return
        text, prompt = sub.text, sub.prompt_text

    try:
        issues = await get_grammar_checker().check(text)
        grammar_summary = "; ".join(i.message for i in issues[:15]) or "none"
        rendered = render(
            "writing_feedback",
            task_prompt=prompt or "(free writing)",
            student_text=text,
            grammar_summary=grammar_summary,
        )
        data = await get_llm().complete_json(rendered)
        if not data.get("summary"):
            # Model yuklanmagan (oflayn rejim) yoki bo'sh javob qaytardi —
            # baho deterministik qoidalar bilan hisoblanadi.
            data = heuristic_writing(text, prompt or "", len(issues))
        feedback = _parse_writing(data, issues)
    except Exception:
        async with session_scope() as db:
            await WritingService(db).mark_failed(submission_id)
        raise

    async with session_scope() as db:
        await WritingService(db).apply_ai_feedback(submission_id, feedback)


def _parse_writing(data: dict, issues: list[GrammarIssue]) -> WritingFeedback:
    rubric = [
        RubricScore(
            criterion=r.get("criterion", "?"),
            score=float(r.get("score", 0)),
            max_score=float(r.get("max_score", 25)),
            comment=r.get("comment", ""),
        )
        for r in data.get("rubric", [])
    ]
    overall = data.get("overall_score")
    if overall is None and rubric:
        total = sum(r.score for r in rubric)
        maxi = sum(r.max_score for r in rubric) or 1
        overall = round(100 * total / maxi)
    return WritingFeedback(
        overall_score=int(overall or 0),
        rubric=rubric,
        grammar_issues=issues,
        summary=data.get("summary", ""),
        strengths=data.get("strengths", []),
        improvements=data.get("improvements", []),
    )


# ── Speaking ──
@celery_app.task(name="app.modules.ai.tasks.evaluate_speaking", bind=True, max_retries=3)
def evaluate_speaking(self, submission_id: str) -> None:  # noqa: ANN001
    try:
        asyncio.run(_run_speaking(uuid.UUID(submission_id)))
    except Exception as exc:  # noqa: BLE001
        log.exception("evaluate_speaking_failed", submission_id=submission_id)
        raise self.retry(exc=exc, countdown=15) from exc


async def _run_speaking(submission_id: uuid.UUID) -> None:
    from app.modules.media.service import MediaService
    from app.modules.speaking.metrics import (
        fluency_score,
        read_aloud_accuracy,
        words_per_minute,
    )
    from app.modules.speaking.service import SpeakingService

    async with session_scope() as db:
        sub = await SpeakingService(db).mark_processing(submission_id)
        if sub is None:
            return
        prompt, reference = sub.prompt_text, sub.reference_text
        media = await MediaService(db).get(sub.audio_media_id)
        audio_path = str(MediaService(db).disk_path(media))

    try:
        transcription = await get_stt().transcribe(audio_path)
        wpm = words_per_minute(len(transcription.words), transcription.duration)
        accuracy, mispronounced = (
            read_aloud_accuracy(reference, transcription.text)
            if reference
            else (None, [])
        )
        fluency = fluency_score(wpm, transcription.duration)

        rendered = render(
            "speaking_feedback",
            task_prompt=prompt or "(open response)",
            transcript=transcription.text,
            duration=round(transcription.duration, 1),
            wpm=wpm,
            accuracy="n/a" if accuracy is None else f"{accuracy}%",
        )
        data = await get_llm().complete_json(rendered)
        if not data.get("summary"):
            data = heuristic_speaking(
                transcription.text,
                wpm=wpm,
                duration=transcription.duration,
                accuracy=accuracy,
            )

        # Yakuniy ball: read-aloud bo'lsa aniqlik + ravonlik; aks holda LLM + ravonlik
        llm_overall = int(data.get("overall_score", 0))
        if accuracy is not None:
            overall = round(0.6 * accuracy + 0.4 * fluency)
        else:
            overall = round(0.6 * llm_overall + 0.4 * fluency)

        report = SpeakingReport(
            transcript=transcription.text,
            duration_seconds=round(transcription.duration, 1),
            words_per_minute=wpm,
            accuracy_percent=accuracy,
            mispronounced_words=mispronounced,
            fluency_score=fluency,
            overall_score=int(max(0, min(100, overall))),
            summary=data.get("summary", ""),
        )
    except Exception:
        async with session_scope() as db:
            await SpeakingService(db).mark_failed(submission_id)
        raise

    async with session_scope() as db:
        await SpeakingService(db).apply_ai_report(submission_id, report)


# ── TTS generatsiya (Piper) ──
@celery_app.task(name="app.modules.ai.tasks.generate_tts", bind=True, max_retries=2)
def generate_tts(self, text: str, out_path: str) -> str:  # noqa: ANN001
    try:
        return asyncio.run(get_tts().synthesize(text, out_path))
    except Exception as exc:  # noqa: BLE001
        log.exception("generate_tts_failed", out_path=out_path)
        raise self.retry(exc=exc, countdown=10) from exc
