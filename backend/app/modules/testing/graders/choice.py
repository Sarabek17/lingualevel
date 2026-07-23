"""MCQ (bitta/ko'p javobli) va True/False graderlari."""

from __future__ import annotations

from app.modules.testing.graders.base import Score, _clamp


class McqSingleGrader:
    """payload: {correct_option_ids: [id]}  response: {selected_option_ids: [id]}"""

    def grade(self, payload: dict, response: dict, max_points: int) -> Score:
        correct = set(payload.get("correct_option_ids", []))
        selected = set(response.get("selected_option_ids", []))
        is_correct = len(selected) == 1 and selected == correct
        return Score(float(max_points) if is_correct else 0.0, max_points, is_correct)


class McqMultiGrader:
    """Ko'p javobli: qisman ball. Har noto'g'ri belgilangan variant ballni kamaytiradi."""

    def grade(self, payload: dict, response: dict, max_points: int) -> Score:
        correct = set(payload.get("correct_option_ids", []))
        selected = set(response.get("selected_option_ids", []))
        if not correct:
            return Score(0.0, max_points, False)

        hits = len(selected & correct)
        wrong = len(selected - correct)
        raw = (hits - wrong) / len(correct)
        ratio = _clamp(raw, 0.0, 1.0)
        return Score(
            round(ratio * max_points, 2),
            max_points,
            is_correct=selected == correct,
            detail={"hits": hits, "wrong": wrong},
        )


class TrueFalseGrader:
    """payload: {answer: bool}  response: {answer: bool}"""

    def grade(self, payload: dict, response: dict, max_points: int) -> Score:
        is_correct = bool(payload.get("answer")) == bool(response.get("answer"))
        return Score(float(max_points) if is_correct else 0.0, max_points, is_correct)
