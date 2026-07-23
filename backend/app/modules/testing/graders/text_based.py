"""Gap-fill, matching, ordering graderlari (qisman ball bilan)."""

from __future__ import annotations

import re
import unicodedata

from app.modules.testing.graders.base import Score, _clamp


def _normalize(text: str, *, case_sensitive: bool) -> str:
    text = unicodedata.normalize("NFKC", text).strip()
    text = re.sub(r"\s+", " ", text)
    return text if case_sensitive else text.casefold()


class GapFillGrader:
    """
    payload: {blanks: [{id, accepted: [str], case_sensitive: bool}]}
    response: {answers: {blank_id: str}}
    Har bo'sh joy uchun qisman ball.
    """

    def grade(self, payload: dict, response: dict, max_points: int) -> Score:
        blanks = payload.get("blanks", [])
        answers = response.get("answers", {})
        if not blanks:
            return Score(0.0, max_points, False)

        correct_count = 0
        per_blank: dict[str, bool] = {}
        for blank in blanks:
            blank_id = str(blank["id"])
            cs = bool(blank.get("case_sensitive", False))
            given = _normalize(str(answers.get(blank_id, "")), case_sensitive=cs)
            accepted = {_normalize(str(a), case_sensitive=cs) for a in blank.get("accepted", [])}
            ok = bool(given) and given in accepted
            per_blank[blank_id] = ok
            correct_count += int(ok)

        ratio = correct_count / len(blanks)
        return Score(
            round(ratio * max_points, 2),
            max_points,
            is_correct=correct_count == len(blanks),
            detail={"per_blank": per_blank},
        )


class MatchingGrader:
    """
    payload: {pairs: [{left, right}]}
    response: {matches: {left: right}}
    Har to'g'ri juftlik uchun qisman ball.
    """

    def grade(self, payload: dict, response: dict, max_points: int) -> Score:
        pairs = payload.get("pairs", [])
        matches = response.get("matches", {})
        if not pairs:
            return Score(0.0, max_points, False)

        correct = sum(1 for p in pairs if matches.get(p["left"]) == p["right"])
        ratio = correct / len(pairs)
        return Score(
            round(ratio * max_points, 2),
            max_points,
            is_correct=correct == len(pairs),
            detail={"correct_pairs": correct, "total": len(pairs)},
        )


class OrderingGrader:
    """
    payload: {correct_order: [id]}
    response: {order: [id]}
    Kendall-tau'ga o'xshash: to'g'ri joydagi elementlar ulushi.
    """

    def grade(self, payload: dict, response: dict, max_points: int) -> Score:
        correct_order = payload.get("correct_order", [])
        given_order = response.get("order", [])
        if not correct_order:
            return Score(0.0, max_points, False)

        matches = sum(
            1
            for i, item in enumerate(correct_order)
            if i < len(given_order) and given_order[i] == item
        )
        ratio = _clamp(matches / len(correct_order), 0.0, 1.0)
        return Score(
            round(ratio * max_points, 2),
            max_points,
            is_correct=given_order == correct_order,
            detail={"correct_positions": matches, "total": len(correct_order)},
        )
