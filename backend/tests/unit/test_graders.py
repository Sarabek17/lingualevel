"""Graderlar — sof funksiya testlari."""

from __future__ import annotations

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


def test_mcq_single_correct():
    s = McqSingleGrader().grade({"correct_option_ids": ["a"]}, {"selected_option_ids": ["a"]}, 10)
    assert s.is_correct and s.awarded == 10


def test_mcq_single_wrong():
    s = McqSingleGrader().grade({"correct_option_ids": ["a"]}, {"selected_option_ids": ["b"]}, 10)
    assert not s.is_correct and s.awarded == 0


def test_mcq_single_multiple_selected_is_wrong():
    s = McqSingleGrader().grade(
        {"correct_option_ids": ["a"]}, {"selected_option_ids": ["a", "b"]}, 10
    )
    assert not s.is_correct


def test_mcq_multi_partial():
    # 2 to'g'ridan 1 tanlangan, xato yo'q → yarim ball
    s = McqMultiGrader().grade(
        {"correct_option_ids": ["a", "b"]}, {"selected_option_ids": ["a"]}, 10
    )
    assert s.awarded == 5.0 and not s.is_correct


def test_mcq_multi_wrong_penalizes():
    s = McqMultiGrader().grade(
        {"correct_option_ids": ["a", "b"]}, {"selected_option_ids": ["a", "c"]}, 10
    )
    # (1 hit - 1 wrong)/2 = 0
    assert s.awarded == 0.0


def test_true_false():
    assert TrueFalseGrader().grade({"answer": True}, {"answer": True}, 5).awarded == 5
    assert TrueFalseGrader().grade({"answer": True}, {"answer": False}, 5).awarded == 0


def test_gap_fill_case_insensitive_and_partial():
    payload = {
        "blanks": [
            {"id": 1, "accepted": ["is", "'s"]},
            {"id": 2, "accepted": ["happy"]},
        ]
    }
    s = GapFillGrader().grade(payload, {"answers": {"1": "IS", "2": "sad"}}, 10)
    assert s.awarded == 5.0 and not s.is_correct


def test_gap_fill_all_correct():
    payload = {"blanks": [{"id": 1, "accepted": ["is"]}]}
    s = GapFillGrader().grade(payload, {"answers": {"1": "is"}}, 10)
    assert s.is_correct and s.awarded == 10


def test_matching_partial():
    payload = {"pairs": [{"left": "a", "right": "1"}, {"left": "b", "right": "2"}]}
    s = MatchingGrader().grade(payload, {"matches": {"a": "1", "b": "3"}}, 10)
    assert s.awarded == 5.0


def test_ordering():
    payload = {"correct_order": ["a", "b", "c"]}
    assert OrderingGrader().grade(payload, {"order": ["a", "b", "c"]}, 9).awarded == 9
    assert OrderingGrader().grade(payload, {"order": ["a", "c", "b"]}, 9).awarded == 3.0
