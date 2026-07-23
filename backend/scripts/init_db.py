"""Dev uchun: barcha jadvallarni yaratadi (create_all). Prod'da alembic ishlatiladi.

Ishga tushirish:  python -m scripts.init_db
"""

from __future__ import annotations

import asyncio

from app.core.db import Base, engine
from app.models_registry import metadata  # noqa: F401 — barcha modellarni yuklaydi


async def main() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    print("[OK] Jadvallar yaratildi (create_all).")


if __name__ == "__main__":
    asyncio.run(main())
