"""AI provayderlar zavodi — sozlamaga qarab haqiqiy adapter yoki fake qaytaradi.

Worker shu zavoddan foydalanadi. Test/GPU'siz rejimda `USE_FAKE_AI=1` qo'yilsa,
platforma AI'siz ham to'liq ishlaydi (baholash deterministik fake bilan).
"""

from __future__ import annotations

import os

from app.modules.ai.ports import GrammarChecker, LLMProvider, STTProvider, TTSProvider


def _use_fake() -> bool:
    return os.getenv("USE_FAKE_AI", "0") == "1"


def _use_fake_grammar() -> bool:
    """LanguageTool alohida konteynerda ishlaydi — GPU ham, model yuklash ham
    talab qilmaydi. Shuning uchun uni LLM'dan mustaqil yoqish mumkin:
    `USE_FAKE_AI=1` bo'lsa ham `USE_FAKE_GRAMMAR=0` bilan haqiqiy tekshiruv ishlaydi.
    """
    return os.getenv("USE_FAKE_GRAMMAR", os.getenv("USE_FAKE_AI", "0")) == "1"


def get_llm() -> LLMProvider:
    if _use_fake():
        # Bo'sh javob — chaqiruvchi oflayn baholash qoidalariga o'tadi
        # (app.modules.ai.scoring). Soxta ball/matn UI'ga chiqmaydi.
        from app.modules.ai.fakes import FakeLLM

        return FakeLLM()
    from app.modules.ai.adapters.ollama_llm import OllamaLLM

    return OllamaLLM()


def get_stt() -> STTProvider:
    if _use_fake():
        from app.modules.ai.fakes import FakeSTT

        return FakeSTT()
    from app.modules.ai.adapters.whisper_stt import WhisperSTT

    return WhisperSTT()


def get_tts() -> TTSProvider:
    if _use_fake():
        from app.modules.ai.fakes import FakeTTS

        return FakeTTS()
    from app.modules.ai.adapters.piper_tts import PiperTTS

    return PiperTTS()


def get_grammar_checker() -> GrammarChecker:
    if _use_fake_grammar():
        from app.modules.ai.fakes import FakeGrammarChecker

        return FakeGrammarChecker()
    from app.modules.ai.adapters.languagetool import LanguageToolChecker

    return LanguageToolChecker()
