"""TTSProvider — Piper adapteri (in-process). CPU'da tez, GPU kerak emas."""

from __future__ import annotations

import asyncio
import wave
from functools import lru_cache
from pathlib import Path

from app.core.config import settings


@lru_cache(maxsize=4)
def _load_voice(voice: str):  # noqa: ANN202
    from piper import PiperVoice

    model_path = Path(settings.piper_models_dir) / f"{voice}.onnx"
    return PiperVoice.load(str(model_path))


class PiperTTS:
    def __init__(self, voice: str | None = None) -> None:
        self.voice = voice or settings.piper_voice

    async def synthesize(self, text: str, out_path: str) -> str:
        await asyncio.to_thread(self._synthesize_sync, text, out_path)
        return out_path

    def _synthesize_sync(self, text: str, out_path: str) -> None:
        voice = _load_voice(self.voice)
        Path(out_path).parent.mkdir(parents=True, exist_ok=True)
        # piper-tts 1.2.x: synthesize_wav WAV formatini (kanal/chastota) o'zi sozlaydi
        with wave.open(out_path, "wb") as wav:
            voice.synthesize_wav(text, wav)
