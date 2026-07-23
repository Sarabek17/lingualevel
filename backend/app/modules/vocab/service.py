"""Vocabulary service — admin to'plamlari, SRS takror sessiyasi (SM-2)."""

from __future__ import annotations

import uuid
from datetime import timedelta

from sqlalchemy import func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.exceptions import NotFoundError
from app.modules.path.srs_clock import Clock, system_clock
from app.modules.users.models import User
from app.modules.vocab.models import (
    UserVocabProgress,
    VocabSet,
    VocabWord,
)
from app.modules.vocab.schemas import (
    ReviewCard,
    ReviewResult,
    VocabSetIn,
    VocabStats,
    VocabWordIn,
)
from app.modules.vocab.sm2 import DEFAULT_EASE, SRSCard
from app.modules.vocab.sm2 import review as sm2_review


class VocabService:
    def __init__(self, db: AsyncSession, clock: Clock = system_clock) -> None:
        self.db = db
        self.clock = clock

    # ── Admin ──
    async def create_set(self, data: VocabSetIn) -> VocabSet:
        vset = VocabSet(**data.model_dump())
        self.db.add(vset)
        await self.db.flush()
        return vset

    async def add_word(self, set_id: uuid.UUID, data: VocabWordIn) -> VocabWord:
        if await self.db.get(VocabSet, set_id) is None:
            raise NotFoundError("To'plam topilmadi")
        word = VocabWord(set_id=set_id, **data.model_dump())
        self.db.add(word)
        await self.db.flush()
        return word

    async def list_sets(self) -> list[VocabSet]:
        rows = await self.db.scalars(
            select(VocabSet).where(VocabSet.deleted_at.is_(None)).order_by(VocabSet.created_at)
        )
        return list(rows)

    async def list_words(self, set_id: uuid.UUID) -> list[VocabWord]:
        rows = await self.db.scalars(select(VocabWord).where(VocabWord.set_id == set_id))
        return list(rows)

    # ── Kursant: SRS sessiyasi ──
    async def due_cards(self, user: User, limit: int = 20) -> list[ReviewCard]:
        """Bugun takrorlanishi kerak bo'lgan + hali o'rganilmagan yangi so'zlar."""
        today = self.clock.today()

        # Muddati kelgan mavjud kartalar
        due_rows = await self.db.execute(
            select(VocabWord)
            .join(UserVocabProgress, UserVocabProgress.word_id == VocabWord.id)
            .where(
                UserVocabProgress.user_id == user.id,
                UserVocabProgress.due_date <= today,
            )
            .limit(limit)
        )
        cards = [self._to_card(w) for w in due_rows.scalars().all()]

        # Bo'sh joy qolsa — yangi (hech takrorlanmagan) so'zlar
        if len(cards) < limit:
            seen_subq = select(UserVocabProgress.word_id).where(
                UserVocabProgress.user_id == user.id
            )
            new_rows = await self.db.execute(
                select(VocabWord)
                .where(VocabWord.id.not_in(seen_subq))
                .limit(limit - len(cards))
            )
            cards.extend(self._to_card(w) for w in new_rows.scalars().all())

        return cards

    async def grade(self, user: User, word_id: uuid.UUID, quality: int) -> ReviewResult:
        prog = await self.db.scalar(
            select(UserVocabProgress).where(
                UserVocabProgress.user_id == user.id,
                UserVocabProgress.word_id == word_id,
            )
        )
        if prog is None:
            prog = UserVocabProgress(
                user_id=user.id,
                word_id=word_id,
                repetitions=0,
                ease_factor=DEFAULT_EASE,
                interval_days=0,
                due_date=self.clock.today(),
            )
            self.db.add(prog)

        card = SRSCard(prog.repetitions, prog.ease_factor, prog.interval_days)
        updated = sm2_review(card, quality)

        prog.repetitions = updated.repetitions
        prog.ease_factor = updated.ease_factor
        prog.interval_days = updated.interval_days
        prog.due_date = self.clock.today() + timedelta(days=updated.interval_days)
        prog.last_reviewed = self.clock.now()
        await self.db.flush()

        return ReviewResult(
            word_id=word_id, next_due=prog.due_date, interval_days=updated.interval_days
        )

    async def stats(self, user: User) -> VocabStats:
        today = self.clock.today()
        total = (await self.db.scalar(select(func.count(VocabWord.id)))) or 0
        learned = (
            await self.db.scalar(
                select(func.count(UserVocabProgress.id)).where(
                    UserVocabProgress.user_id == user.id,
                    UserVocabProgress.repetitions >= 1,
                )
            )
        ) or 0
        due = (
            await self.db.scalar(
                select(func.count(UserVocabProgress.id)).where(
                    UserVocabProgress.user_id == user.id,
                    UserVocabProgress.due_date <= today,
                )
            )
        ) or 0
        return VocabStats(total_words=total, learned=learned, due_today=due)

    @staticmethod
    def _to_card(word: VocabWord) -> ReviewCard:
        return ReviewCard(
            word_id=word.id,
            term=word.term,
            translation=word.translation,
            transcription=word.transcription,
            example=word.example,
            audio_media_id=word.audio_media_id,
        )
