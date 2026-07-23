"""To'liq o'quv oqimi: admin kontent yaratadi → kursant dars → test → keyingi dars ochiladi."""

from __future__ import annotations

import pytest

from tests.integration.conftest import auth_header

pytestmark = pytest.mark.asyncio(loop_scope="session")

API = "/api/v1"


async def test_full_learning_flow(client):
    admin = await auth_header(client, "admin1")

    # ── Admin: kurs → modul → 2 dars ──
    course = (await client.post(f"{API}/content/courses", json={"title": "Beginner"}, headers=admin)).json()
    await client.post(f"{API}/content/courses/{course['id']}/status", json={"status": "published"}, headers=admin)
    module = (await client.post(f"{API}/content/courses/{course['id']}/modules", json={"title": "Unit 1"}, headers=admin)).json()
    await client.post(f"{API}/content/modules/{module['id']}/status", json={"status": "published"}, headers=admin)

    l1 = (await client.post(f"{API}/content/modules/{module['id']}/lessons", json={"title": "L1", "order_index": 1, "pass_threshold": 50}, headers=admin)).json()
    l2 = (await client.post(f"{API}/content/modules/{module['id']}/lessons", json={"title": "L2", "order_index": 2}, headers=admin)).json()
    for lid in (l1["id"], l2["id"]):
        await client.post(f"{API}/content/lessons/{lid}/status", json={"status": "published"}, headers=admin)

    # ── Admin: savol + test (dars 1 ga) ──
    q = (await client.post(f"{API}/testing/admin/questions", json={
        "type": "true_false", "prompt": "Sky is blue?", "payload": {"answer": True}, "points": 1
    }, headers=admin)).json()
    test = (await client.post(f"{API}/testing/admin/tests", json={
        "title": "L1 test", "kind": "lesson_exercise", "lesson_id": l1["id"],
        "pass_threshold": 50, "shuffle_questions": False
    }, headers=admin)).json()
    await client.post(f"{API}/testing/admin/tests/{test['id']}/questions", json={"question_ids": [q["id"]]}, headers=admin)

    # ── Kursant (conftest fixture'da yaratilgan) ──
    stud = await auth_header(client, "stud1")

    # ── Kursant: yo'l holati (1-dars ochiq, 2-dars qulf) ──
    path = (await client.get(f"{API}/learn/courses/{course['id']}/path", headers=stud)).json()
    states = {ln["lesson_id"]: ln["state"] for mod in path["modules"] for ln in mod["lessons"]}
    assert states[l1["id"]] == "unlocked"
    assert states[l2["id"]] == "locked"

    # ── Dars 1 ochiladi va test_id qaytadi ──
    ld = (await client.get(f"{API}/learn/lessons/{l1['id']}", headers=stud)).json()
    assert ld["test_id"] == test["id"]

    # ── Dars 2 qulf → 403 LESSON_LOCKED ──
    r = await client.get(f"{API}/learn/lessons/{l2['id']}", headers=stud)
    assert r.status_code == 403
    assert r.json()["error"]["code"] == "LESSON_LOCKED"

    # ── Testni topshirish (to'g'ri javob) ──
    attempt = (await client.post(f"{API}/testing/tests/{test['id']}/attempts", headers=stud)).json()
    qid = attempt["questions"][0]["id"]
    assert attempt["questions"][0]["payload"] == {}  # javob kursantga ketmagan
    result = (await client.post(f"{API}/testing/attempts/{attempt['attempt_id']}/submit", json={
        "answers": [{"question_id": qid, "response": {"answer": True}}]
    }, headers=stud)).json()

    assert result["passed"] is True
    assert result["score_percent"] == 100
    assert result["progression"]["unlocked_lesson_id"] == l2["id"]
    assert result["progression"]["xp_gained"] > 0

    # ── Yo'l yangilandi: 1-dars tugatilgan, 2-dars ochiq ──
    path2 = (await client.get(f"{API}/learn/courses/{course['id']}/path", headers=stud)).json()
    states2 = {ln["lesson_id"]: ln["state"] for mod in path2["modules"] for ln in mod["lessons"]}
    assert states2[l1["id"]] == "completed"
    assert states2[l2["id"]] == "unlocked"

    # ── Endi 2-dars ochiladi (403 emas) ──
    r = await client.get(f"{API}/learn/lessons/{l2['id']}", headers=stud)
    assert r.status_code == 200

    # ── Gamifikatsiya: XP to'plandi, streak boshlandi ──
    gam = (await client.get(f"{API}/learn/gamification", headers=stud)).json()
    assert gam["xp_total"] > 0
    assert gam["streak_days"] == 1


async def test_security_student_cannot_create_content(client):
    stud = await auth_header(client, "stud1")
    r = await client.post(f"{API}/content/courses", json={"title": "hack"}, headers=stud)
    assert r.status_code == 403
    assert r.json()["error"]["code"] == "FORBIDDEN"


async def test_login_wrong_password(client):
    r = await client.post(f"{API}/auth/login", json={"username": "stud1", "password": "wrong"})
    assert r.status_code == 401
