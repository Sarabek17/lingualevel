"""Jadvallarni yaratadi (create_all) va alembic'ni head'ga stamp qiladi.

Bu tez o'rnatish yo'li (dev/demo va bir marta ishlaydigan bootstrap uchun).
create_all'dan so'ng alembic_version jadvali `head` ga belgilanadi — shunda
KELAJAKDA `alembic upgrade head` to'g'ri ishlaydi (jadval allaqachon bor deb
xato bermaydi). Toza production deploy'da to'g'ridan-to'g'ri `alembic upgrade head`
ni ishlatish ham mumkin (bu skript o'rniga).

Ishga tushirish:  python -m scripts.init_db
"""

from __future__ import annotations

import asyncio
from pathlib import Path

from app.core.db import Base, engine
from app.models_registry import metadata  # noqa: F401 — barcha modellarni yuklaydi


async def _create_tables() -> None:
    async with engine.begin() as conn:
        await conn.run_sync(Base.metadata.create_all)
    await engine.dispose()  # stamp bosqichi uchun ulanishlarni bo'shatamiz


def _stamp_alembic_head() -> None:
    """alembic_version = head — kelajakdagi migratsiyalar ziddiyatsiz ishlashi uchun.

    `command.stamp` env.py orqali o'z (async) engine'ini yaratadi; shu sabab
    buni asyncio konteksti TASHQARISIDA chaqiramiz (ichma-ich event loop bo'lmasin).
    """
    from alembic.config import Config

    from alembic import command

    ini_path = Path(__file__).resolve().parent.parent / "alembic.ini"
    cfg = Config(str(ini_path))
    command.stamp(cfg, "head")


def main() -> None:
    asyncio.run(_create_tables())
    print("[OK] Jadvallar yaratildi (create_all).")
    _stamp_alembic_head()
    print("[OK] Alembic head'ga stamp qilindi (kelajakdagi migratsiyalar uchun).")


if __name__ == "__main__":
    main()
