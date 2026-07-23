# Backend (API + CPU worker) — CPU image
FROM python:3.12-slim AS base

ENV PYTHONUNBUFFERED=1 \
    PYTHONDONTWRITEBYTECODE=1 \
    PIP_NO_CACHE_DIR=1

# LanguageTool/whisper emas — bu image faqat API va CPU worker uchun.
# libmagic — fayl MIME tekshiruvi uchun; ffmpeg — audio konvertatsiya (whisper input).
RUN apt-get update && apt-get install -y --no-install-recommends \
    libmagic1 ffmpeg curl \
    && rm -rf /var/lib/apt/lists/*

WORKDIR /app

COPY backend/pyproject.toml ./
RUN pip install --upgrade pip && pip install .

COPY backend/ ./

# Media va model papkalari volume sifatida ulanadi
RUN mkdir -p /data/media /data/models

EXPOSE 8000

# Standart: API server (compose command bilan almashtiriladi)
CMD ["uvicorn", "app.main:app", "--host", "0.0.0.0", "--port", "8000", "--workers", "2"]
