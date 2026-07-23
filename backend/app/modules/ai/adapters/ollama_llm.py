"""LLMProvider — Ollama HTTP API adapteri (Llama 3.3 8B)."""

from __future__ import annotations

import json

import httpx
import structlog

from app.core.config import settings

log = structlog.get_logger(__name__)


class OllamaLLM:
    def __init__(
        self,
        base_url: str | None = None,
        model: str | None = None,
        timeout: int | None = None,
    ) -> None:
        self.base_url = (base_url or settings.ollama_url).rstrip("/")
        self.model = model or settings.llm_model
        self.timeout = timeout or settings.llm_timeout_seconds

    async def complete(self, prompt: str, *, temperature: float = 0.2) -> str:
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(
                f"{self.base_url}/api/generate",
                json={
                    "model": self.model,
                    "prompt": prompt,
                    "stream": False,
                    "options": {"temperature": temperature},
                },
            )
            resp.raise_for_status()
            return resp.json().get("response", "")

    async def complete_json(self, prompt: str, *, temperature: float = 0.2) -> dict:
        """Ollama'ning `format=json` rejimi bilan majburiy JSON javob."""
        async with httpx.AsyncClient(timeout=self.timeout) as client:
            resp = await client.post(
                f"{self.base_url}/api/generate",
                json={
                    "model": self.model,
                    "prompt": prompt,
                    "stream": False,
                    "format": "json",
                    "options": {"temperature": temperature},
                },
            )
            resp.raise_for_status()
            raw = resp.json().get("response", "{}")
        try:
            return json.loads(raw)
        except json.JSONDecodeError:
            log.warning("llm_json_parse_failed", raw=raw[:500])
            return {}
