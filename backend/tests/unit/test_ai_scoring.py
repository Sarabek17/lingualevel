"""Oflayn baholash qoidalari — sof funksiyalar."""

from app.modules.ai.scoring import (
    heuristic_speaking,
    heuristic_writing,
    score_coherence,
    score_grammar,
    score_task_achievement,
    score_vocabulary,
    sentence_count,
    words_of,
)

GOOD_TEXT = (
    "Every morning I wake up at six o'clock and prepare for training. "
    "After breakfast we study English because our commander wants us to read "
    "technical manuals. However, grammar is still difficult for me, so I "
    "practise writing short reports every evening. Finally I review new "
    "vocabulary before sleeping, and my results are improving steadily."
)


def test_words_and_sentences():
    assert words_of("Hello, world! It's me.") == ["hello", "world", "it's", "me"]
    assert sentence_count("One. Two! Three?") == 3
    assert sentence_count("") == 0


def test_task_achievement_grows_with_length():
    assert score_task_achievement(0) == 0
    assert score_task_achievement(10) < score_task_achievement(30) < score_task_achievement(60)
    assert score_task_achievement(60) == 25
    assert score_task_achievement(500) == 25  # yuqori chegara


def test_coherence_rewards_sentences_and_linkers():
    assert score_coherence(0, 0) == 0
    assert score_coherence(1, 0) == 4
    assert score_coherence(4, 4) == 25
    assert score_coherence(50, 50) == 25  # chegaradan oshmaydi


def test_grammar_penalises_error_density():
    assert score_grammar(40, 0) == 25
    assert score_grammar(40, 2) < 25
    assert score_grammar(20, 10) == 0  # xato zich — nolga tushadi
    assert score_grammar(0, 0) == 0


def test_vocabulary_rewards_variety():
    repetitive = ["good"] * 20
    varied = ["different", "vocabulary", "improves", "results", "steadily"]
    assert score_vocabulary(repetitive) < score_vocabulary(varied)
    assert score_vocabulary([]) == 0


def test_writing_result_has_llm_shape():
    data = heuristic_writing(GOOD_TEXT, "Describe your day.", issue_count=1)
    assert set(data) == {"overall_score", "rubric", "summary", "strengths", "improvements"}
    assert len(data["rubric"]) == 4
    assert sum(r["score"] for r in data["rubric"]) == data["overall_score"]
    assert all(0 <= r["score"] <= r["max_score"] == 25 for r in data["rubric"])
    assert 0 <= data["overall_score"] <= 100
    # UI'da ko'rinadigan matn bo'sh bo'lmasligi kerak (avval "fake" chiqardi)
    assert data["summary"].strip()
    assert "fake" not in data["summary"].lower()


def test_writing_is_deterministic_and_length_sensitive():
    weak = heuristic_writing("I go school.", "Describe your day.", issue_count=3)
    strong = heuristic_writing(GOOD_TEXT, "Describe your day.", issue_count=0)
    assert weak["overall_score"] < strong["overall_score"]
    assert heuristic_writing(GOOD_TEXT, "x", 0) == heuristic_writing(GOOD_TEXT, "x", 0)
    assert weak["improvements"]  # zaif javobga tavsiya beriladi


def test_empty_writing_scores_zero():
    data = heuristic_writing("", "Describe your day.", issue_count=0)
    assert data["overall_score"] == 0
    assert data["summary"].strip()


def test_speaking_uses_accuracy_when_present():
    open_answer = heuristic_speaking("I wake up early", wpm=90, duration=12, accuracy=None)
    read_aloud = heuristic_speaking("I wake up early", wpm=90, duration=12, accuracy=100)
    assert read_aloud["overall_score"] > open_answer["overall_score"]
    assert "so'z/daqiqa" in read_aloud["summary"]
    assert "100%" in read_aloud["summary"]


def test_speaking_flags_silence_and_short_answers():
    silent = heuristic_speaking("", wpm=0, duration=3, accuracy=None)
    assert silent["overall_score"] == 0
    assert "mikrofon" in silent["summary"].lower()

    short = heuristic_speaking("hello world", wpm=80, duration=2, accuracy=None)
    assert "qisqa" in short["summary"]
