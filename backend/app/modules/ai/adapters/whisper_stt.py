"""STTProvider — faster-whisper adapteri (in-process, worker ichida).

Model lazy-load qilinadi va worker jarayonida bir marta yuklanadi (og'ir).
faster-whisper o'rnatilmagan dev muhitida import xatosi aniq bo'ladi.
"""

from __future__ import annotations

import asyncio
from functools import lru_cache

from app.core.config import settings
from app.modules.ai.schemas import Transcription, WordTiming


@lru_cache(maxsize=1)
def _load_model():  # noqa: ANN202 (faster_whisper tipi lazy)
    from faster_whisper import WhisperModel

    return WhisperModel(
        settings.whisper_model,
        device=settings.whisper_device,
        compute_type=settings.whisper_compute_type,
    )


class WhisperSTT:
    async def transcribe(self, audio_path: str, *, language: str = "en") -> Transcription:
        # Sinxron, CPU/GPU-bound ishni thread'ga chiqaramiz (event loop bloklanmasin)
        return await asyncio.to_thread(self._transcribe_sync, audio_path, language)

    def _transcribe_sync(self, audio_path: str, language: str) -> Transcription:
        model = _load_model()
        segments, info = model.transcribe(
            audio_path, language=language, word_timestamps=True, vad_filter=True
        )
        words: list[WordTiming] = []
        text_parts: list[str] = []
        for seg in segments:
            text_parts.append(seg.text)
            for w in seg.words or []:
                words.append(
                    WordTiming(
                        word=w.word.strip(),
                        start=w.start,
                        end=w.end,
                        probability=getattr(w, "probability", 1.0),
                    )
                )
        return Transcription(
            text="".join(text_parts).strip(),
            language=info.language,
            duration=info.duration,
            words=words,
        )
