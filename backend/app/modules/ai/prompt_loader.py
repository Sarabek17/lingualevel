"""Promptlarni .md fayllardan yuklaydi (kodda emas — metodist ham tahrirlashi mumkin)."""

from __future__ import annotations

from functools import lru_cache
from pathlib import Path

_PROMPTS_DIR = Path(__file__).parent / "prompts"


@lru_cache(maxsize=16)
def _load(name: str) -> str:
    return (_PROMPTS_DIR / f"{name}.md").read_text(encoding="utf-8")


def render(name: str, **kwargs: object) -> str:
    """`{placeholder}` larni to'ldiradi. Prompt fayllarda `{{` `}}` literal qavslar."""
    return _load(name).format(**kwargs)
