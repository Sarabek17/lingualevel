"""GrammarChecker — LanguageTool HTTP API adapteri (offline Grammarly)."""

from __future__ import annotations

import httpx

from app.core.config import settings
from app.modules.ai.schemas import GrammarIssue


class LanguageToolChecker:
    def __init__(self, base_url: str | None = None) -> None:
        self.base_url = (base_url or settings.languagetool_url).rstrip("/")

    async def check(self, text: str, *, language: str = "en-US") -> list[GrammarIssue]:
        async with httpx.AsyncClient(timeout=30) as client:
            resp = await client.post(
                f"{self.base_url}/v2/check",
                data={"text": text, "language": language},
            )
            resp.raise_for_status()
            matches = resp.json().get("matches", [])

        return [
            GrammarIssue(
                offset=m["offset"],
                length=m["length"],
                message=m["message"],
                replacements=[r["value"] for r in m.get("replacements", [])[:5]],
                rule_id=m.get("rule", {}).get("id"),
                category=m.get("rule", {}).get("category", {}).get("name"),
            )
            for m in matches
        ]
