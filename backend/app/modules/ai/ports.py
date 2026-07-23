"""AI interfeyslari (ports). Backend faqat shularni biladi — modellar ALMASHTIRILADI.

Adapterlar (ollama, whisper, piper, languagetool) shu protokollarni bajaradi.
Testlarda esa Fake* implementatsiyalar (ai/fakes.py) ishlatiladi.
"""

from __future__ import annotations

from typing import Protocol

from app.modules.ai.schemas import GrammarIssue, Transcription


class LLMProvider(Protocol):
    async def complete(self, prompt: str, *, temperature: float = 0.2) -> str: ...

    async def complete_json(self, prompt: str, *, temperature: float = 0.2) -> dict: ...


class STTProvider(Protocol):
    async def transcribe(self, audio_path: str, *, language: str = "en") -> Transcription: ...


class TTSProvider(Protocol):
    async def synthesize(self, text: str, out_path: str) -> str: ...


class GrammarChecker(Protocol):
    async def check(self, text: str, *, language: str = "en-US") -> list[GrammarIssue]: ...
