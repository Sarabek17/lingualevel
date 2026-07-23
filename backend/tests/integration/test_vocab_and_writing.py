"""Vocab (SRS) va Writing (AI orkestratsiya, fake provayderlar bilan) oqimlari."""

from __future__ import annotations

import uuid

import pytest

from tests.integration.conftest import auth_header

pytestmark = pytest.mark.asyncio(loop_scope="session")

API = "/api/v1"


async def test_vocab_srs_flow(client):
    admin = await auth_header(client, "admin1")
    stud = await auth_header(client, "stud1")

    # Admin: to'plam + so'zlar
    vset = (await client.post(f"{API}/vocab/admin/sets", json={"title": "Set A"}, headers=admin)).json()
    for term, tr in [("dog", "it"), ("cat", "mushuk"), ("sun", "quyosh")]:
        r = await client.post(
            f"{API}/vocab/admin/sets/{vset['id']}/words",
            json={"term": term, "translation": tr},
            headers=admin,
        )
        assert r.status_code == 201

    # Kursant: takror sessiyasi (yangi so'zlar chiqadi)
    session = (await client.get(f"{API}/vocab/review/session", headers=stud)).json()
    assert len(session) >= 3

    # Bitta kartani "oson" (5) baholaydi → keyingi muddat oldинга suriladi
    word_id = session[0]["word_id"]
    graded = (await client.post(
        f"{API}/vocab/review/grade", json={"word_id": word_id, "quality": 5}, headers=stud
    )).json()
    assert graded["interval_days"] >= 1

    # Statistika: kamida 1 so'z o'rganildi
    stats = (await client.get(f"{API}/vocab/stats", headers=stud)).json()
    assert stats["total_words"] >= 3
    assert stats["learned"] >= 1


async def test_writing_ai_flow(client):
    """Writing topshirish → AI taskni to'g'ridan-to'g'ri ishlatish → feedback (FakeLLM)."""
    stud = await auth_header(client, "stud1")

    submission = (await client.post(
        f"{API}/writing/submissions",
        json={"prompt_text": "Describe your day.", "text": "I wake up early and study English every day."},
        headers=stud,
    )).json()
    assert submission["status"] == "pending"
    assert submission["word_count"] == 9

    # Celery worker test'da ishlamaydi — AI task korutinasini to'g'ridan-to'g'ri ishlatamiz
    from app.modules.ai.tasks import _run_writing

    await _run_writing(uuid.UUID(submission["id"]))

    # Endi AI baho qo'yilgan bo'lishi kerak (fake: overall_score=70 → needs_review)
    result = (await client.get(f"{API}/writing/submissions/{submission['id']}", headers=stud)).json()
    assert result["status"] == "needs_review"
    assert result["ai_score"] is not None
    assert result["ai_feedback"] is not None


async def test_student_can_list_published_courses(client):
    """Kursant /learn/courses orqali e'lon qilingan kurslarni ko'radi (staff endpoint emas)."""
    admin = await auth_header(client, "admin1")
    stud = await auth_header(client, "stud1")

    # Admin kurs yaratib e'lon qiladi
    course = (await client.post(f"{API}/content/courses", json={"title": "Published C"}, headers=admin)).json()
    await client.post(f"{API}/content/courses/{course['id']}/status", json={"status": "published"}, headers=admin)
    # Qoralama kurs (kursant ko'rmasligi kerak)
    await client.post(f"{API}/content/courses", json={"title": "Draft C"}, headers=admin)

    courses = (await client.get(f"{API}/learn/courses", headers=stud)).json()
    titles = {c["title"] for c in courses}
    assert "Published C" in titles
    assert "Draft C" not in titles


async def test_student_audio_upload_allowed_image_rejected(client):
    """Kursant speaking uchun audio yuklaydi; boshqa turlar (rasm) rad etiladi."""
    stud = await auth_header(client, "stud1")

    # Audio (ruxsat)
    r = await client.post(
        f"{API}/media",
        files={"file": ("voice.wav", b"RIFF....WAVEfmt fake", "audio/wav")},
        headers=stud,
    )
    assert r.status_code == 200, r.text
    assert r.json()["kind"] == "audio"

    # Rasm (kursant uchun rad etiladi)
    r = await client.post(
        f"{API}/media",
        files={"file": ("pic.png", b"\x89PNG fake", "image/png")},
        headers=stud,
    )
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "VALIDATION_ERROR"


async def test_writing_teacher_review_unlocks_nothing_without_lesson(client):
    """Darsga bog'lanmagan writing tasdiqlanadi (progressiyasiz)."""
    admin = await auth_header(client, "admin1")
    stud = await auth_header(client, "stud1")

    submission = (await client.post(
        f"{API}/writing/submissions",
        json={"prompt_text": "Free write", "text": "This is my short essay about school."},
        headers=stud,
    )).json()

    from app.modules.ai.tasks import _run_writing

    await _run_writing(uuid.UUID(submission["id"]))

    # O'qituvchi navbatda ko'radi va tasdiqlaydi
    queue = (await client.get(f"{API}/writing/review/queue", headers=admin)).json()
    assert any(s["id"] == submission["id"] for s in queue)

    reviewed = (await client.post(
        f"{API}/writing/review/{submission['id']}",
        json={"final_score": 85, "teacher_comment": "Good work"},
        headers=admin,
    )).json()
    assert reviewed["status"] == "approved"
    assert reviewed["final_score"] == 85
