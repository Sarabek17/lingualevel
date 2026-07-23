"""Vocabulary HTTP endpoints — admin to'plamlari + kursant SRS sessiyasi."""

from __future__ import annotations

import uuid

from fastapi import APIRouter, Depends, status

from app.core.deps import CurrentUser, DbSession, require_staff
from app.modules.vocab.schemas import (
    ReviewCard,
    ReviewGrade,
    ReviewResult,
    VocabSetIn,
    VocabSetOut,
    VocabStats,
    VocabWordIn,
    VocabWordOut,
)
from app.modules.vocab.service import VocabService

# ── Admin ──
admin_router = APIRouter(
    prefix="/vocab/admin", tags=["vocab-admin"], dependencies=[Depends(require_staff)]
)


@admin_router.post("/sets", response_model=VocabSetOut, status_code=status.HTTP_201_CREATED)
async def create_set(payload: VocabSetIn, db: DbSession) -> VocabSetOut:
    return VocabSetOut.model_validate(await VocabService(db).create_set(payload))


@admin_router.post(
    "/sets/{set_id}/words", response_model=VocabWordOut, status_code=status.HTTP_201_CREATED
)
async def add_word(set_id: uuid.UUID, payload: VocabWordIn, db: DbSession) -> VocabWordOut:
    return VocabWordOut.model_validate(await VocabService(db).add_word(set_id, payload))


# ── Kursant ──
router = APIRouter(prefix="/vocab", tags=["vocab"])


@router.get("/sets", response_model=list[VocabSetOut])
async def list_sets(_user: CurrentUser, db: DbSession) -> list[VocabSetOut]:
    sets = await VocabService(db).list_sets()
    return [VocabSetOut.model_validate(s) for s in sets]


@router.get("/review/session", response_model=list[ReviewCard])
async def review_session(user: CurrentUser, db: DbSession, limit: int = 20) -> list[ReviewCard]:
    return await VocabService(db).due_cards(user, limit)


@router.post("/review/grade", response_model=ReviewResult)
async def grade_card(payload: ReviewGrade, user: CurrentUser, db: DbSession) -> ReviewResult:
    return await VocabService(db).grade(user, payload.word_id, payload.quality)


@router.get("/stats", response_model=VocabStats)
async def vocab_stats(user: CurrentUser, db: DbSession) -> VocabStats:
    return await VocabService(db).stats(user)
