"""Testlar va GPU'siz dev uchun soxta (deterministik) AI provayderlar."""

from __future__ import annotations

from app.modules.ai.schemas import GrammarIssue, Transcription, WordTiming


class FakeLLM:
    def __init__(self, response: str = "", json_response: dict | None = None) -> None:
        self._response = response
        self._json = json_response or {}

    async def complete(self, prompt: str, *, temperature: float = 0.2) -> str:
        return self._response

    async def complete_json(self, prompt: str, *, temperature: float = 0.2) -> dict:
        return dict(self._json)


class FakeSTT:
    def __init__(self, text: str = "hello world") -> None:
        self._text = text

    async def transcribe(self, audio_path: str, *, language: str = "en") -> Transcription:
        words = self._text.split()
        return Transcription(
            text=self._text,
            duration=float(len(words)),
            words=[WordTiming(word=w, start=i, end=i + 1) for i, w in enumerate(words)],
        )


class FakeTTS:
    async def synthesize(self, text: str, out_path: str) -> str:
        return out_path


class FakeGrammarChecker:
    def __init__(self, issues: list[GrammarIssue] | None = None) -> None:
        self._issues = issues or []

    async def check(self, text: str, *, language: str = "en-US") -> list[GrammarIssue]:
        return list(self._issues)
