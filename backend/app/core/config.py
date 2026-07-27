"""Yagona konfiguratsiya nuqtasi. Barcha sozlamalar faqat shu orqali o'qiladi."""

from functools import lru_cache
from typing import Annotated

from pydantic import Field, field_validator, model_validator
from pydantic_settings import BaseSettings, NoDecode, SettingsConfigDict

# Dev standart JWT kaliti. Production'da majburiy o'zgartiriladi
# (pastdagi _validate_production_security validatori shuni ta'minlaydi).
_DEV_JWT_SECRET = "dev-only-change-me"  # noqa: S105 — maxfiy emas, faqat dev default


class Settings(BaseSettings):
    model_config = SettingsConfigDict(
        env_file=".env",
        env_file_encoding="utf-8",
        extra="ignore",
        case_sensitive=False,
    )

    # Ilova
    app_name: str = "EnglishTeacher"
    environment: str = "development"
    debug: bool = True
    api_prefix: str = "/api/v1"
    # NoDecode: pydantic-settings env qiymatini JSON deb o'qimasin — CSV validatorimiz ishlaydi
    cors_origins: Annotated[list[str], NoDecode] = Field(
        default_factory=lambda: ["http://localhost:5173"]
    )

    # Ma'lumotlar bazasi
    database_url: str = "postgresql+asyncpg://et:et_password@localhost:5432/englishteacher"

    # Redis / Celery
    redis_url: str = "redis://localhost:6379/0"
    celery_broker_url: str = "redis://localhost:6379/1"
    celery_result_backend: str = "redis://localhost:6379/2"

    # Xavfsizlik
    jwt_secret: str = _DEV_JWT_SECRET
    jwt_algorithm: str = "HS256"
    access_ttl_minutes: int = 30
    refresh_ttl_days: int = 14
    login_max_attempts: int = 5
    login_window_seconds: int = 300

    # Media
    media_root: str = "/data/media"
    max_upload_mb: int = 500

    # O'quv logikasi
    pass_threshold_default: int = 80
    daily_xp_goal_default: int = 50
    # AI bahosi avtomatik yakuniy bo'lsinmi (True), yoki o'qituvchi tasdig'i kutilsinmi (False)
    writing_auto_approve: bool = False
    speaking_auto_approve: bool = False

    # AI: LLM (CPU uchun 3B tavsiya; GPU'da llama3.3:8b)
    ollama_url: str = "http://localhost:11434"
    llm_model: str = "llama3.2:3b"
    llm_timeout_seconds: int = 180

    # AI: STT (CPU uchun small; GPU'da medium/large)
    whisper_model: str = "small"
    whisper_device: str = "cpu"
    whisper_compute_type: str = "int8"

    # AI: TTS
    piper_voice: str = "en_US-lessac-medium"
    piper_models_dir: str = "/data/models/piper"

    # AI: Grammatika
    languagetool_url: str = "http://localhost:8010"
    languagetool_lang: str = "en-US"

    @field_validator("cors_origins", mode="before")
    @classmethod
    def _split_csv(cls, v: object) -> object:
        if isinstance(v, str):
            return [item.strip() for item in v.split(",") if item.strip()]
        return v

    @model_validator(mode="after")
    def _validate_production_security(self) -> "Settings":
        """Production'da zaif/standart maxfiylik sozlamalari bilan ishga tushishni to'sish.

        Klient `.env.example` ni o'zgartirmasdan deploy qilsa, jimgina taxmin
        qilinadigan JWT kalit ishlatilmasligi uchun tez muvaffaqiyatsizlik (fail-fast).
        """
        if self.environment == "production":
            secret = self.jwt_secret
            if (
                secret == _DEV_JWT_SECRET
                or "CHANGE_ME" in secret
                or len(secret.encode()) < 32
            ):
                raise ValueError(
                    "ENVIRONMENT=production uchun JWT_SECRET kuchli bo'lishi shart "
                    "(kamida 32 bayt; standart yoki CHANGE_ME emas). Yarating:\n"
                    '  python -c "import secrets; print(secrets.token_urlsafe(48))"'
                )
        return self

    @property
    def is_production(self) -> bool:
        return self.environment == "production"

    @property
    def max_upload_bytes(self) -> int:
        return self.max_upload_mb * 1024 * 1024


@lru_cache
def get_settings() -> Settings:
    return Settings()


settings = get_settings()
