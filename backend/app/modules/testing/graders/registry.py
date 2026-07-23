"""Savol turi → grader xaritasi. Yangi tur qo'shish = 1 grader + 1 qator shu yerda."""

from __future__ import annotations

from app.modules.testing.graders.base import Grader
from app.modules.testing.graders.choice import (
    McqMultiGrader,
    McqSingleGrader,
    TrueFalseGrader,
)
from app.modules.testing.graders.text_based import (
    GapFillGrader,
    MatchingGrader,
    OrderingGrader,
)
from app.modules.testing.models import QuestionType

GraderRegistry: dict[QuestionType, Grader] = {
    QuestionType.mcq_single: McqSingleGrader(),
    QuestionType.mcq_multi: McqMultiGrader(),
    QuestionType.true_false: TrueFalseGrader(),
    QuestionType.gap_fill: GapFillGrader(),
    QuestionType.matching: MatchingGrader(),
    QuestionType.ordering: OrderingGrader(),
}


def get_grader(question_type: QuestionType) -> Grader | None:
    """Avtomatik grader qaytaradi. writing/speaking uchun None (AI+inson baholaydi)."""
    return GraderRegistry.get(question_type)
