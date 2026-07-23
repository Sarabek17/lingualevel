"""Birinchi admin foydalanuvchini yaratadi.

Ishga tushirish:  python -m scripts.create_admin <username> <full_name> <password>
"""

from __future__ import annotations

import asyncio
import sys

from app.core.db import session_scope
from app.core.security import hash_password
from app.models_registry import metadata  # noqa: F401 — barcha jadvallar (FK) ro'yxatga olinadi
from app.modules.users.models import User, UserRole
from app.modules.users.repository import UserRepository


async def main(username: str, full_name: str, password: str) -> None:
    async with session_scope() as db:
        repo = UserRepository(db)
        if await repo.get_by_username(username) is not None:
            print(f"[WARN] '{username}' allaqachon mavjud.")
            return
        repo.add(
            User(
                username=username,
                full_name=full_name,
                password_hash=hash_password(password),
                role=UserRole.admin,
            )
        )
    print(f"[OK] Admin yaratildi: {username}")


if __name__ == "__main__":
    if len(sys.argv) != 4:
        print("Foydalanish: python -m scripts.create_admin <username> <full_name> <password>")
        sys.exit(1)
    asyncio.run(main(sys.argv[1], sys.argv[2], sys.argv[3]))
