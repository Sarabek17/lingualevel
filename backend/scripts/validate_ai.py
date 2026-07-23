"""Real AI validatsiyasi — 4 provayderni HAQIQIY chaqiruv bilan tekshiradi.

Modellar yuklangan va servislar ishga tushgandan keyin ishlating (klient serverida):
  python -m scripts.validate_ai

Har provayder alohida tekshiriladi; biri ishlamasa qolganlari davom etadi.
Piper→Whisper round-trip: Piper audio yasaydi, Whisper uni transkripsiya qiladi.
"""

from __future__ import annotations

import asyncio
import sys
import tempfile
import wave
from pathlib import Path

from app.core.config import settings
from app.modules.ai.factory import (
    get_grammar_checker,
    get_llm,
    get_stt,
    get_tts,
)
from app.modules.ai.prompt_loader import render

_results: list[tuple[str, bool, str]] = []


def _record(name: str, ok: bool, detail: str = "") -> None:
    _results.append((name, ok, detail))
    mark = "[OK]  " if ok else "[FAIL]"
    print(f"{mark} {name}: {detail}")


async def check_languagetool() -> None:
    try:
        issues = await get_grammar_checker().check("She go to school. I has a apple.")
        _record(
            "LanguageTool (grammatika)",
            len(issues) >= 1,
            f"{len(issues)} ta xato topildi",
        )
    except Exception as e:  # noqa: BLE001
        _record("LanguageTool (grammatika)", False, f"XATO: {e}")


async def check_piper(out_path: str) -> bool:
    try:
        await get_tts().synthesize("Hello, welcome to English class.", out_path)
        with wave.open(out_path, "rb") as w:
            dur = w.getnframes() / w.getframerate()
        _record("Piper (TTS)", dur > 1.0, f"{dur:.2f}s audio yaratildi")
        return dur > 1.0
    except Exception as e:  # noqa: BLE001
        _record("Piper (TTS)", False, f"XATO: {e}")
        return False


async def check_whisper(audio_path: str) -> None:
    try:
        result = await get_stt().transcribe(audio_path)
        low = result.text.lower()
        ok = "english" in low or "welcome" in low
        _record("faster-whisper (STT)", ok, f"transkript: {result.text!r}")
    except Exception as e:  # noqa: BLE001
        _record("faster-whisper (STT)", False, f"XATO: {e}")


async def check_ollama() -> None:
    try:
        prompt = render(
            "writing_feedback",
            task_prompt="Describe your day.",
            student_text="I wake up early and study English every day.",
            grammar_summary="none",
        )
        data = await get_llm().complete_json(prompt)
        ok = isinstance(data, dict) and ("overall_score" in data or "rubric" in data)
        _record(
            "Ollama (LLM)",
            ok,
            f"model={settings.llm_model}, JSON kalitlari: {list(data.keys())[:5]}",
        )
    except Exception as e:  # noqa: BLE001
        _record("Ollama (LLM)", False, f"XATO: {e}")


async def main() -> int:
    if __import__("os").getenv("USE_FAKE_AI") == "1":
        print("[WARN] USE_FAKE_AI=1 — bu fake provayderlarni tekshiradi, real emas!")

    print("=== Real AI provayderlar validatsiyasi ===\n")
    tmp = Path(tempfile.gettempdir()) / "et_ai_check.wav"

    await check_languagetool()
    audio_ok = await check_piper(str(tmp))
    if audio_ok:
        await check_whisper(str(tmp))
    else:
        _record("faster-whisper (STT)", False, "Piper audio bo'lmagani uchun o'tkazildi")
    await check_ollama()

    passed = sum(1 for _, ok, _ in _results if ok)
    total = len(_results)
    print(f"\n=== NATIJA: {passed}/{total} provayder ishlayapti ===")
    if passed < total:
        print("Ishlamayotganlar uchun: servislar ishga tushganini va modellar")
        print("yuklanganini tekshiring (docs/DEPLOY.md).")
    return 0 if passed == total else 1


if __name__ == "__main__":
    sys.exit(asyncio.run(main()))
