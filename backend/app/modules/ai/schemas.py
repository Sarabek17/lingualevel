"""AI natija DTO'lari — barcha AI ishlari shu tuzilmalarni qaytaradi."""

from __future__ import annotations

from pydantic import BaseModel, Field


class GrammarIssue(BaseModel):
    offset: int
    length: int
    message: str
    replacements: list[str] = Field(default_factory=list)
    rule_id: str | None = None
    category: str | None = None


class RubricScore(BaseModel):
    criterion: str  # "Task Achievement" | "Coherence" | "Grammar" | "Vocabulary"
    score: float
    max_score: float
    comment: str = ""


class WritingFeedback(BaseModel):
    overall_score: int = Field(ge=0, le=100)
    rubric: list[RubricScore] = Field(default_factory=list)
    grammar_issues: list[GrammarIssue] = Field(default_factory=list)
    summary: str = ""
    strengths: list[str] = Field(default_factory=list)
    improvements: list[str] = Field(default_factory=list)


class WordTiming(BaseModel):
    word: str
    start: float
    end: float
    probability: float = 1.0


class Transcription(BaseModel):
    text: str
    language: str = "en"
    duration: float = 0.0
    words: list[WordTiming] = Field(default_factory=list)


class SpeakingReport(BaseModel):
    transcript: str
    duration_seconds: float
    words_per_minute: float
    # Read-aloud uchun: asl matnga nisbatan to'g'ri o'qilgan so'zlar ulushi
    accuracy_percent: float | None = None
    mispronounced_words: list[str] = Field(default_factory=list)
    fluency_score: int = Field(default=0, ge=0, le=100)
    overall_score: int = Field(default=0, ge=0, le=100)
    summary: str = ""
