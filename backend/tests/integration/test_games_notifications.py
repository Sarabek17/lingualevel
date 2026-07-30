"""O'yinli bo'lim oqimi + bildirishnomalar: o'yin → progress/XP → notification panel."""

from __future__ import annotations

import pytest

from tests.integration.conftest import auth_header

pytestmark = pytest.mark.asyncio(loop_scope="session")

API = "/api/v1"


async def _make_course_with_lesson(client, admin, *, title: str, threshold: int = 60):
    course = (
        await client.post(f"{API}/content/courses", json={"title": title}, headers=admin)
    ).json()
    await client.post(
        f"{API}/content/courses/{course['id']}/status",
        json={"status": "published"},
        headers=admin,
    )
    module = (
        await client.post(
            f"{API}/content/courses/{course['id']}/modules",
            json={"title": "Unit"},
            headers=admin,
        )
    ).json()
    await client.post(
        f"{API}/content/modules/{module['id']}/status",
        json={"status": "published"},
        headers=admin,
    )
    lesson = (
        await client.post(
            f"{API}/content/modules/{module['id']}/lessons",
            json={"title": "Game L1", "order_index": 1, "pass_threshold": threshold},
            headers=admin,
        )
    ).json()
    await client.post(
        f"{API}/content/lessons/{lesson['id']}/status",
        json={"status": "published"},
        headers=admin,
    )
    return course, module, lesson


async def test_game_section_flow(client):
    admin = await auth_header(client, "admin1")

    course, module, lesson = await _make_course_with_lesson(client, admin, title="Games 101")

    # ── O'yin bo'limi qo'shiladi (payload = manba) ──
    payload = {
        "game_type": "word_match",
        "data": {"pairs": [{"en": "hello", "uz": "salom"}, {"en": "book", "uz": "kitob"}]},
        "config": {},
    }
    section = (
        await client.post(
            f"{API}/content/lessons/{lesson['id']}/sections",
            json={"type": "game", "order_index": 1, "payload": payload},
            headers=admin,
        )
    ).json()
    assert section["type"] == "game"
    assert section["payload"]["game_type"] == "word_match"

    # ── Kursant darsda payload'ni ko'radi ──
    stud = await auth_header(client, "stud1")
    ld = (await client.get(f"{API}/learn/lessons/{lesson['id']}", headers=stud)).json()
    game_sections = [s for s in ld["sections"] if s["type"] == "game"]
    assert game_sections and game_sections[0]["payload"]["game_type"] == "word_match"

    # ── O'yin natijasi: o'tish balidan past → dars tugamaydi ──
    r = await client.post(
        f"{API}/learn/sections/{section['id']}/game-result",
        json={"score_percent": 40},
        headers=stud,
    )
    assert r.status_code == 200
    prog = r.json()
    assert prog["lesson_completed"] is False
    assert prog["xp_gained"] == 0

    # ── O'yin natijasi: o'tish balidan yuqori → dars tugaydi, XP keladi ──
    r = await client.post(
        f"{API}/learn/sections/{section['id']}/game-result",
        json={"score_percent": 95},
        headers=stud,
    )
    prog = r.json()
    assert prog["lesson_completed"] is True
    assert prog["xp_gained"] > 0
    assert prog["stars"] >= 2

    # ── Noto'g'ri ball rad etiladi ──
    r = await client.post(
        f"{API}/learn/sections/{section['id']}/game-result",
        json={"score_percent": 150},
        headers=stud,
    )
    assert r.status_code == 422

    # ── O'yin bo'lmagan bo'limga natija yuborib bo'lmaydi ──
    text_section = (
        await client.post(
            f"{API}/content/lessons/{lesson['id']}/sections",
            json={"type": "text", "order_index": 2, "body": "Hi"},
            headers=admin,
        )
    ).json()
    r = await client.post(
        f"{API}/learn/sections/{text_section['id']}/game-result",
        json={"score_percent": 90},
        headers=stud,
    )
    assert r.status_code == 422
    assert r.json()["error"]["code"] == "VALIDATION_ERROR"


async def test_notifications_flow(client):
    admin = await auth_header(client, "admin1")
    stud = await auth_header(client, "stud1")

    # ── Yangi kurs e'lon qilinsa kursantga xabar boradi ──
    before = (await client.get(f"{API}/notifications/unread-count", headers=stud)).json()[
        "count"
    ]
    await _make_course_with_lesson(client, admin, title="Notify Course")
    after = (await client.get(f"{API}/notifications/unread-count", headers=stud)).json()[
        "count"
    ]
    assert after > before

    # ── Ro'yxat sahifalanadi va oxirgi xabar ko'rinadi ──
    page = (await client.get(f"{API}/notifications?page=1&size=10", headers=stud)).json()
    assert page["total"] >= 1
    course_notes = [n for n in page["items"] if n["type"] == "course"]
    assert course_notes and "Notify Course" in course_notes[0]["body"]
    assert course_notes[0]["is_read"] is False

    # ── Bittasini o'qilgan deb belgilash ──
    nid = course_notes[0]["id"]
    marked = (await client.post(f"{API}/notifications/{nid}/read", headers=stud)).json()
    assert marked["is_read"] is True

    # ── Boshqa foydalanuvchi xabarini o'qiy olmaydi ──
    r = await client.post(f"{API}/notifications/{nid}/read", headers=admin)
    assert r.status_code == 404

    # ── Hammasini o'qilgan qilish ──
    res = (await client.post(f"{API}/notifications/read-all", headers=stud)).json()
    assert res["updated"] >= 0
    count = (await client.get(f"{API}/notifications/unread-count", headers=stud)).json()[
        "count"
    ]
    assert count == 0
