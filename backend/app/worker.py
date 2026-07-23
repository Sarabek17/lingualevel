"""Celery ilovasi — GPU va CPU navbatlari.

gpu navbati: LLM (Ollama) va Whisper ishlari — concurrency past (VRAM himoyasi).
cpu navbati: Piper TTS, LanguageTool, eksport — kengroq.
"""

from __future__ import annotations

from celery import Celery

from app.core.config import settings
from app.models_registry import metadata  # noqa: F401 — barcha jadvallar (FK) ro'yxatga olinadi

celery_app = Celery(
    "englishteacher",
    broker=settings.celery_broker_url,
    backend=settings.celery_result_backend,
)

celery_app.conf.update(
    task_default_queue="cpu",
    task_acks_late=True,
    worker_prefetch_multiplier=1,  # og'ir tasklar navbatda adolatli taqsimlansin
    task_track_started=True,
    task_routes={
        "app.modules.ai.tasks.evaluate_writing": {"queue": "gpu"},
        "app.modules.ai.tasks.evaluate_speaking": {"queue": "gpu"},
        "app.modules.ai.tasks.generate_tts": {"queue": "cpu"},
    },
)

celery_app.autodiscover_tasks(["app.modules.ai"])


def enqueue(task_name: str, *args: object) -> None:
    """Vazifani nomi bo'yicha navbatga qo'yish (import siklini oldini oladi)."""
    celery_app.send_task(task_name, args=list(args))
