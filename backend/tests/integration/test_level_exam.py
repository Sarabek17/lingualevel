"""Daraja imtihoni to'liq oqimi (mijoz talabi).

O'qituvchi daraja uchun savol banki yuklaydi (istalgancha) → kursant darajaning
barcha darslarini tugatadi → imtihonda 100 ta savol tushadi → 60 tadan kam to'g'ri
javob berса keyingi daraja OCHILMAYDI → qayta topshirib 60 ta to'g'ri javob bersa
ochiladi. O'qituvchi natijalarni ko'radi. Savolga audio biriktirish ham sinaladi.

Boshqa integratsiya testlari A1 darajasida ishlaydi; bu test o'zining B2/C1
darajalarini ishlatadi — shu bois global qulflash boshqa testlarga ta'sir qilmaydi.
"""

from __future__ import annotations

import pytest

from tests.integration.conftest import auth_header

pytestmark = pytest.mark.asyncio(loop_scope="session")

API = "/api/v1"

# Bankda imtihonda tushadigandan ko'p savol bo'ladi (tasodifiy 100 tasi tanlanadi)
BANK_SIZE = 120
DRAW_COUNT = 100
PASS_THRESHOLD = 60

# Minimal haqiqiy WAV sarlavhasi (media MIME sniff uni audio deb tanaydi)
WAV_BYTES = b"RIFF\x24\x00\x00\x00WAVEfmt " + b"\x00" * 64


async def _publish_course(client, admin, title: str, level: str, lessons: int) -> dict:
    """Kurs + modul + `lessons` ta e'lon qilingan dars yaratadi."""
    course = (
        await client.post(
            f"{API}/content/courses",
            json={"title": title, "level": level, "order_index": 50},
            headers=admin,
        )
    ).json()
    await client.post(
        f"{API}/content/courses/{course['id']}/status", json={"status": "published"}, headers=admin
    )
    module = (
        await client.post(
            f"{API}/content/courses/{course['id']}/modules",
            json={"title": f"{title} moduli"},
            headers=admin,
        )
    ).json()
    await client.post(
        f"{API}/content/modules/{module['id']}/status", json={"status": "published"}, headers=admin
    )

    created = []
    for i in range(1, lessons + 1):
        lesson = (
            await client.post(
                f"{API}/content/modules/{module['id']}/lessons",
                json={"title": f"{title} — dars {i}", "order_index": i, "pass_threshold": 50},
                headers=admin,
            )
        ).json()
        await client.post(
            f"{API}/content/lessons/{lesson['id']}/status",
            json={"status": "published"},
            headers=admin,
        )
        created.append(lesson)
    return {"course": course, "module": module, "lessons": created}


async def _lesson_test(client, admin, lesson_id: str) -> dict:
    """Darsga 1 savolli test biriktiradi (darsni tugatish uchun)."""
    question = (
        await client.post(
            f"{API}/testing/admin/questions",
            json={"type": "true_false", "prompt": "2+2=4?", "payload": {"answer": True}},
            headers=admin,
        )
    ).json()
    test = (
        await client.post(
            f"{API}/testing/admin/tests",
            json={
                "title": "dars mashqi",
                "kind": "lesson_exercise",
                "lesson_id": lesson_id,
                "pass_threshold": 50,
                "shuffle_questions": False,
            },
            headers=admin,
        )
    ).json()
    await client.post(
        f"{API}/testing/admin/tests/{test['id']}/questions",
        json={"question_ids": [question["id"]]},
        headers=admin,
    )
    return test


async def _complete_lesson(client, student, test_id: str) -> None:
    attempt = (
        await client.post(f"{API}/testing/tests/{test_id}/attempts", headers=student)
    ).json()
    await client.post(
        f"{API}/testing/attempts/{attempt['attempt_id']}/submit",
        json={
            "answers": [
                {"question_id": q["id"], "response": {"answer": True}}
                for q in attempt["questions"]
            ]
        },
        headers=student,
    )


async def _sit_exam(client, student, level: str, correct: int) -> dict:
    """Imtihonni topshiradi: `correct` ta savolga to'g'ri, qolganiga xato javob."""
    attempt = (
        await client.post(f"{API}/exams/levels/{level}/attempts", headers=student)
    ).json()
    assert len(attempt["questions"]) == DRAW_COUNT, "imtihonda aynan 100 ta savol tushishi kerak"
    answers = [
        {"question_id": q["id"], "response": {"answer": i < correct}}
        for i, q in enumerate(attempt["questions"])
    ]
    return (
        await client.post(
            f"{API}/testing/attempts/{attempt['attempt_id']}/submit",
            json={"answers": answers},
            headers=student,
        )
    ).json()


async def test_level_exam_gates_next_level(client):
    admin = await auth_header(client, "admin1")

    # ── Kursant (imtihon uchun alohida hisob) ──
    await client.post(
        f"{API}/users",
        json={
            "username": "examstud",
            "full_name": "Imtihon Kursanti",
            "password": "pass1234",
            "role": "student",
            "level": "B2",
        },
        headers=admin,
    )
    student = await auth_header(client, "examstud")

    # ── Ikki daraja: B2 (imtihonli) va C1 (ochilishi kerak bo'lgan) ──
    b2 = await _publish_course(client, admin, "B2 kursi", "B2", lessons=2)
    c1 = await _publish_course(client, admin, "C1 kursi", "C1", lessons=1)

    # ── O'qituvchi imtihonni sozlaydi: 100 savol tushadi, 60% o'tish bali ──
    exam = (
        await client.post(
            f"{API}/exams/admin/levels/B2/exam",
            json={"draw_count": DRAW_COUNT, "pass_threshold": PASS_THRESHOLD},
            headers=admin,
        )
    ).json()
    assert exam["draw_count"] == 100
    assert exam["correct_needed"] == 60  # 100 tadan 60 tasi
    assert exam["bank_ready"] is False  # bank hali bo'sh

    # ── Bank to'lmagan → imtihon hali gating qilmaydi: C1 ochiq ──
    assert (
        await client.get(f"{API}/learn/courses/{c1['course']['id']}/path", headers=student)
    ).status_code == 200

    # ── O'qituvchi ommaviy yuklaydi (istalgancha savol) ──
    bulk = (
        await client.post(
            f"{API}/exams/admin/levels/B2/questions/bulk",
            json={
                "questions": [
                    {
                        "type": "true_false",
                        "prompt": f"B2 imtihon savoli {i}",
                        "payload": {"answer": True},
                        "points": 1,
                        "topic_tag": "grammar",
                    }
                    for i in range(BANK_SIZE)
                ]
            },
            headers=admin,
        )
    ).json()
    assert bulk["created"] == BANK_SIZE
    assert bulk["bank_size"] == BANK_SIZE
    assert bulk["bank_ready"] is True  # 120 >= 100

    # ── Endi B2 gating: C1 kursi yopiq ──
    locked = await client.get(f"{API}/learn/courses/{c1['course']['id']}/path", headers=student)
    assert locked.status_code == 403
    assert locked.json()["error"]["code"] == "LEVEL_LOCKED"
    assert locked.json()["error"]["details"]["required_level"] == "B2"

    lesson_locked = await client.get(
        f"{API}/learn/lessons/{c1['lessons'][0]['id']}", headers=student
    )
    assert lesson_locked.status_code == 403

    # ── B2 darslari tugamagan → imtihon boshlanmaydi ──
    early = await client.post(f"{API}/exams/levels/B2/attempts", headers=student)
    assert early.status_code == 409
    assert early.json()["error"]["code"] == "EXAM_NOT_AVAILABLE"
    assert early.json()["error"]["details"]["reason"] == "lessons_incomplete"

    # ── Kursant B2 darslarini tugatadi ──
    for lesson in b2["lessons"]:
        test = await _lesson_test(client, admin, lesson["id"])
        await _complete_lesson(client, student, test["id"])

    levels = (await client.get(f"{API}/exams/levels", headers=student)).json()
    b2_row = next(row for row in levels if row["level"] == "B2")
    assert b2_row["lessons_completed"] == b2_row["lessons_total"] == 2
    assert b2_row["exam"]["state"] == "available"
    assert b2_row["exam"]["correct_needed"] == 60
    c1_row = next(row for row in levels if row["level"] == "C1")
    assert c1_row["accessible"] is False
    assert c1_row["state"] == "locked"
    assert c1_row["blocked_by_level"] == "B2"

    # ── 1-urinish: 100 tadan 55 ta to'g'ri → yiqiladi ──
    fail = await _sit_exam(client, student, "B2", correct=55)
    assert fail["score_percent"] == 55
    assert fail["passed"] is False
    assert fail["progression"]["level_exam"]["passed"] is False
    assert fail["progression"]["level_exam"]["correct_count"] == 55
    assert fail["progression"]["level_exam"]["unlocked_level"] is None

    still_locked = await client.get(
        f"{API}/learn/courses/{c1['course']['id']}/path", headers=student
    )
    assert still_locked.status_code == 403

    # ── 2-urinish: aynan 60 ta to'g'ri → o'tadi, C1 ochiladi ──
    ok = await _sit_exam(client, student, "B2", correct=60)
    assert ok["score_percent"] == 60
    assert ok["passed"] is True
    level_exam = ok["progression"]["level_exam"]
    assert level_exam["passed"] is True
    assert level_exam["correct_count"] == 60
    assert level_exam["question_count"] == 100
    assert level_exam["unlocked_level"] == "C1"
    assert level_exam["xp_gained"] > 0  # birinchi o'tish bonusi

    opened = await client.get(f"{API}/learn/courses/{c1['course']['id']}/path", headers=student)
    assert opened.status_code == 200
    assert (
        await client.get(f"{API}/learn/lessons/{c1['lessons'][0]['id']}", headers=student)
    ).status_code == 200

    levels_after = (await client.get(f"{API}/exams/levels", headers=student)).json()
    assert next(r for r in levels_after if r["level"] == "B2")["state"] == "passed"
    assert next(r for r in levels_after if r["level"] == "C1")["accessible"] is True

    # ── O'qituvchi natijalarni ko'radi ──
    results = (
        await client.get(f"{API}/exams/admin/levels/B2/results", headers=admin)
    ).json()
    row = next(r for r in results if r["username"] == "examstud")
    assert row["attempts"] == 2
    assert row["best_score"] == 60
    assert row["correct_best"] == 60
    assert row["passed"] is True

    attempts = (
        await client.get(f"{API}/exams/admin/levels/B2/attempts", headers=admin)
    ).json()
    assert attempts["total"] == 2
    assert {a["correct_count"] for a in attempts["items"]} == {55, 60}

    detail = (
        await client.get(
            f"{API}/exams/admin/attempts/{attempts['items'][0]['attempt_id']}", headers=admin
        )
    ).json()
    assert detail["question_count"] == 100
    assert detail["username"] == "examstud"
    assert detail["answers"][0]["correct_payload"] == {"answer": True}  # o'qituvchi ko'radi

    # ── Admin ko'rinishi: daraja qatori ──
    admin_levels = (await client.get(f"{API}/exams/admin/levels", headers=admin)).json()
    b2_admin = next(r for r in admin_levels if r["level"] == "B2")
    assert b2_admin["exam"]["bank_size"] == BANK_SIZE
    assert b2_admin["exam"]["bank_ready"] is True
    assert b2_admin["students_attempted"] >= 1
    assert b2_admin["students_passed"] >= 1


async def test_exam_bank_rejects_manual_question_types(client):
    """Daraja imtihoni bankiga writing/speaking savollari tushmaydi (avtomatik ball uchun)."""
    admin = await auth_header(client, "admin1")
    await client.post(
        f"{API}/exams/admin/levels/C2/exam", json={"draw_count": 5}, headers=admin
    )

    single = await client.post(
        f"{API}/exams/admin/levels/C2/questions",
        json={"type": "writing", "prompt": "Insho yozing", "payload": {"min_words": 50}},
        headers=admin,
    )
    assert single.status_code == 422
    assert single.json()["error"]["code"] == "VALIDATION_ERROR"

    bulk = (
        await client.post(
            f"{API}/exams/admin/levels/C2/questions/bulk",
            json={
                "questions": [
                    {"type": "mcq_single", "prompt": "Yaxshi savol", "payload": {
                        "options": [{"id": "a", "text": "A"}, {"id": "b", "text": "B"}],
                        "correct_option_ids": ["a"],
                    }},
                    {"type": "speaking", "prompt": "Gapiring", "payload": {"reference": "hi"}},
                ]
            },
            headers=admin,
        )
    ).json()
    assert bulk["created"] == 1
    assert len(bulk["skipped"]) == 1
    assert "speaking" in bulk["skipped"][0]


async def test_exam_question_with_audio(client):
    """Imtihon savoliga audio biriktirish (listening savollari uchun)."""
    admin = await auth_header(client, "admin1")
    await client.post(
        f"{API}/exams/admin/levels/C2/exam", json={"draw_count": 5}, headers=admin
    )

    media = (
        await client.post(
            f"{API}/media",
            files={"file": ("listening.wav", WAV_BYTES, "audio/wav")},
            headers=admin,
        )
    ).json()
    assert media["kind"] == "audio"

    question = (
        await client.post(
            f"{API}/exams/admin/levels/C2/questions",
            json={
                "type": "mcq_single",
                "prompt": "Audioni tinglang: nima deyildi?",
                "media_id": media["id"],
                "payload": {
                    "options": [{"id": "a", "text": "Salom"}, {"id": "b", "text": "Xayr"}],
                    "correct_option_ids": ["a"],
                },
            },
            headers=admin,
        )
    ).json()
    assert question["media_id"] == media["id"]

    bank = (
        await client.get(f"{API}/exams/admin/levels/C2/questions?size=200", headers=admin)
    ).json()
    audio_questions = [q for q in bank["items"] if q["media_id"]]
    assert len(audio_questions) == 1

    config = (
        await client.post(
            f"{API}/exams/admin/levels/C2/exam", json={"draw_count": 5}, headers=admin
        )
    ).json()
    assert config["audio_questions"] == 1

    # Bankdan olib tashlash
    await client.delete(
        f"{API}/exams/admin/levels/C2/questions/{question['id']}", headers=admin
    )
    after = (
        await client.get(f"{API}/exams/admin/levels/C2/questions?size=200", headers=admin)
    ).json()
    assert all(q["media_id"] is None for q in after["items"])


async def test_exam_defaults_match_client_requirement(client):
    """Standart sozlama: 100 ta savol tushadi, 60% (60 ta) o'tish bali."""
    admin = await auth_header(client, "admin1")
    exam = (
        await client.post(f"{API}/exams/admin/levels/C1/exam", json={}, headers=admin)
    ).json()
    assert exam["draw_count"] == 100
    assert exam["pass_threshold"] == 60
    assert exam["correct_needed"] == 60
    assert exam["bank_ready"] is False


async def test_exam_can_be_deleted_and_stops_gating(client):
    """O'qituvchi imtihonni o'chirsa o'sha daraja keyingisini bloklamay qoladi.

    B2 imtihonidan o'tgan `examstud` bilan ishlaymiz: uning uchun qulfni endi
    faqat C1 imtihoni ushlab turadi — o'chirilgach C2 ochilishi kerak.
    """
    admin = await auth_header(client, "admin1")
    student = await auth_header(client, "examstud")  # B2 imtihonidan o'tgan

    # C2 darajasida kurs + C1 uchun tayyor imtihon (1 savol tushadi, bankda 1 ta bor)
    c2 = await _publish_course(client, admin, "O'chirish testi C2", "C2", lessons=1)
    await client.post(
        f"{API}/exams/admin/levels/C1/exam", json={"draw_count": 1}, headers=admin
    )
    await client.post(
        f"{API}/exams/admin/levels/C1/questions/bulk",
        json={
            "questions": [
                {"type": "true_false", "prompt": "Gating savoli", "payload": {"answer": True}}
            ]
        },
        headers=admin,
    )

    locked = await client.get(f"{API}/learn/courses/{c2['course']['id']}/path", headers=student)
    assert locked.status_code == 403
    assert locked.json()["error"]["details"]["required_level"] == "C1"

    deleted = await client.delete(f"{API}/exams/admin/levels/C1/exam", headers=admin)
    assert deleted.status_code == 204

    reopened = await client.get(f"{API}/learn/courses/{c2['course']['id']}/path", headers=student)
    assert reopened.status_code == 200

    levels = (await client.get(f"{API}/exams/admin/levels", headers=admin)).json()
    assert next(r for r in levels if r["level"] == "C1")["exam"] is None

    # Imtihon qayta yaratilsa bank bo'sh bo'ladi (eski savollar ham olib tashlangan)
    fresh = (
        await client.post(f"{API}/exams/admin/levels/C1/exam", json={}, headers=admin)
    ).json()
    assert fresh["bank_size"] == 0
    await client.delete(f"{API}/exams/admin/levels/C1/exam", headers=admin)


async def test_student_cannot_manage_exams(client):
    stud = await auth_header(client, "stud1")
    assert (
        await client.get(f"{API}/exams/admin/levels", headers=stud)
    ).status_code == 403
    assert (
        await client.post(f"{API}/exams/admin/levels/A1/exam", json={}, headers=stud)
    ).status_code == 403
