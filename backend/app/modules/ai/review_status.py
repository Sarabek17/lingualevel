"""Writing/Speaking topshiriqlari uchun umumiy status (AI + inson baholash oqimi)."""

from __future__ import annotations

import enum


class SubmissionStatus(str, enum.Enum):
    pending = "pending"  # navbatda
    processing = "processing"  # AI baholamoqda
    needs_review = "needs_review"  # AI tugatdi, o'qituvchi tasdig'ini kutmoqda
    approved = "approved"  # yakuniy (inson tasdiqladi yoki avto-tasdiq)
    failed = "failed"  # AI xatolik bilan tugadi
