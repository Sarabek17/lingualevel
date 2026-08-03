"""Build/reliz oldidan: koddan tashqi (CDN/internet) havolalarni qidiradi.

Internetsiz muhitda sahifa buzilmasligi uchun (ARXITEKTURA 6-tamoyil).
Ishga tushirish:  python -m scripts.check_offline <papka>
"""

from __future__ import annotations

import re
import sys
from pathlib import Path

# Ruxsat etilgan lokal manzillar (server ichidagi servislar).
# noqa: S104 — bu tarmoqqa bog'lanish emas, matn ichidan qidiriladigan ro'yxat.
_ALLOWED = (
    "localhost",
    "127.0.0.1",
    "0.0.0.0",  # noqa: S104
    "ollama",
    "languagetool",
    "redis",
    "postgres",
)
_URL_RE = re.compile(r"https?://([a-zA-Z0-9.\-]+)")
# Testlar brauzerga chiqmaydi — ASGI transport uchun soxta base_url ishlatadi,
# shuning uchun ular tekshiruvdan tashqarida.
_SKIP_DIRS = {"node_modules", ".git", "dist", "build", "__pycache__", ".venv", "models", "tests"}
_EXTS = {".ts", ".tsx", ".js", ".jsx", ".html", ".css", ".py"}


def main(root: str) -> int:
    root_path = Path(root)
    offenders: list[str] = []
    for path in root_path.rglob("*"):
        if path.is_dir() or path.suffix not in _EXTS:
            continue
        if any(part in _SKIP_DIRS for part in path.parts):
            continue
        text = path.read_text(encoding="utf-8", errors="ignore")
        for lineno, line in enumerate(text.splitlines(), 1):
            for host in _URL_RE.findall(line):
                if not any(a in host for a in _ALLOWED):
                    offenders.append(f"{path}:{lineno}  →  {host}")

    if offenders:
        print("[FAIL] Tashqi havolalar topildi (internetsiz muhitda ishlamaydi):")
        for o in offenders:
            print("  ", o)
        return 1
    print("[OK] Tashqi havola topilmadi - offline uchun toza.")
    return 0


if __name__ == "__main__":
    sys.exit(main(sys.argv[1] if len(sys.argv) > 1 else "."))
