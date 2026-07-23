"""Savol payload'ini kursant uchun tozalash — to'g'ri javoblar HECH QACHON ketmaydi.

Bu — xavfsizlikning muhim nuqtasi (ARXITEKTURA 9.5).
"""

from __future__ import annotations

import random

from app.modules.testing.models import QuestionType


def public_payload(qtype: QuestionType, payload: dict) -> dict:
    """Kursantga yuboriladigan, javobsiz payload."""
    match qtype:
        case QuestionType.mcq_single | QuestionType.mcq_multi:
            return {"options": payload.get("options", [])}

        case QuestionType.true_false:
            return {}

        case QuestionType.gap_fill:
            return {
                "text_template": payload.get("text_template", ""),
                "blanks": [{"id": b["id"]} for b in payload.get("blanks", [])],
            }

        case QuestionType.matching:
            pairs = payload.get("pairs", [])
            rights = [p["right"] for p in pairs]
            random.shuffle(rights)
            return {"lefts": [p["left"] for p in pairs], "rights": rights}

        case QuestionType.ordering:
            items = list(payload.get("items", []))
            random.shuffle(items)
            return {"items": items}

        case QuestionType.writing:
            return {
                "min_words": payload.get("min_words", 0),
                "max_words": payload.get("max_words"),
                "rubric": payload.get("rubric", []),
            }

        case QuestionType.speaking:
            return {
                "prompt_audio_id": payload.get("prompt_audio_id"),
                "min_seconds": payload.get("min_seconds", 0),
                "reference_text": payload.get("reference_text"),  # read-aloud uchun
            }

    return {}
