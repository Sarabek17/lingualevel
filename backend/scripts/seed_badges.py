"""Nishonlarni (badges) DB ga yozadi — badges.py qoidalaridan.

Ishga tushirish:  python -m scripts.seed_badges
"""

from __future__ import annotations

import asyncio

from app.core.db import session_scope
from app.models_registry import metadata  # noqa: F401 — barcha jadvallar (FK) ro'yxatga olinadi
from app.modules.path.badges import BADGE_RULES
from app.modules.path.models import Badge
from app.modules.path.repository import PathRepository


async def main() -> None:
    async with session_scope() as db:
        repo = PathRepository(db)
        created = 0
        for rule in BADGE_RULES:
            if await repo.get_badge_by_code(rule.code) is None:
                db.add(
                    Badge(
                        code=rule.code,
                        title=rule.title,
                        description=rule.description,
                        icon=rule.icon,
                    )
                )
                created += 1
    print(f"[OK] {created} ta nishon yaratildi (jami {len(BADGE_RULES)}).")


if __name__ == "__main__":
    asyncio.run(main())
