"""Yuk sinovi — N kursant bir vaqtda real o'quv sessiyasini bajaradi.

Oqim (har kursant): login -> /learn/courses -> path -> lesson -> test urinishi ->
submit -> gamification. Login argon2 xesh tekshiruvi CPU-og'ir — eng og'ir nuqta,
shu bois ko'p kursant bir vaqtda kirganda tizim chidamliligini shu o'lchaydi.

Ishga tushirish (stack ishlab turgan holda):
    python -m scripts.loadtest [N] [ROUNDS]
      N       = bir vaqtdagi kursantlar soni (default 50)
      ROUNDS  = har kursant sessiyani necha marta takrorlaydi (default 1)

Muhit o'zgaruvchilari:
    LOADTEST_BASE      (default https://localhost/api/v1)
    LOADTEST_ADMIN     (default admin)
    LOADTEST_ADMIN_PW  (default admin123)

Eslatma: test uchun `loadstuNNN` nomli kursantlar yaratiladi (idempotent).
Ular real hisoblar — sinovdan keyin admin panelidan o'chirish mumkin.
"""

from __future__ import annotations

import asyncio
import os
import statistics
import sys
import time

import httpx

BASE = os.getenv("LOADTEST_BASE", "https://localhost/api/v1")
ADMIN_USER = os.getenv("LOADTEST_ADMIN", "admin")
ADMIN_PW = os.getenv("LOADTEST_ADMIN_PW", "admin123")
STU_PW = "kursant123"  # noqa: S105 — sinov kursantlari uchun

N = int(sys.argv[1]) if len(sys.argv) > 1 else 50
ROUNDS = int(sys.argv[2]) if len(sys.argv) > 2 else 1

timings: dict[str, list[float]] = {}
errors: list[str] = []


def rec(stage: str, ms: float) -> None:
    timings.setdefault(stage, []).append(ms)


async def timed(stage: str, coro):  # noqa: ANN001, ANN201
    t0 = time.perf_counter()
    r = await coro
    rec(stage, (time.perf_counter() - t0) * 1000)
    return r


async def admin_token(client: httpx.AsyncClient) -> str:
    r = await client.post(f"{BASE}/auth/login", json={"username": ADMIN_USER, "password": ADMIN_PW})
    r.raise_for_status()
    return r.json()["access_token"]


async def ensure_students(client: httpx.AsyncClient, token: str, n: int) -> list[str]:
    hdr = {"Authorization": f"Bearer {token}"}
    names = [f"loadstu{i:03d}" for i in range(n)]
    for name in names:
        r = await client.post(
            f"{BASE}/users",
            headers=hdr,
            json={
                "username": name,
                "full_name": f"Load {name}",
                "password": STU_PW,
                "role": "student",
            },
        )
        if r.status_code not in (201, 400, 409):
            r.raise_for_status()
    return names


async def discover(client: httpx.AsyncClient, username: str) -> tuple[str, str, str]:
    r = await client.post(f"{BASE}/auth/login", json={"username": username, "password": STU_PW})
    r.raise_for_status()
    hdr = {"Authorization": f"Bearer {r.json()['access_token']}"}
    courses = (await client.get(f"{BASE}/learn/courses", headers=hdr)).json()
    course_id = courses[0]["id"]
    path = (await client.get(f"{BASE}/learn/courses/{course_id}/path", headers=hdr)).json()
    lesson_id = None
    for mod in path["modules"]:
        for node in mod["lessons"]:
            if node.get("state") in ("unlocked", "completed"):
                lesson_id = node["lesson_id"]
                break
        if lesson_id:
            break
    if lesson_id is None:
        lesson_id = path["modules"][0]["lessons"][0]["lesson_id"]
    lesson = (await client.get(f"{BASE}/learn/lessons/{lesson_id}", headers=hdr)).json()
    return course_id, lesson_id, lesson["test_id"]


async def session(
    client: httpx.AsyncClient, username: str, course_id: str, lesson_id: str, test_id: str
) -> None:
    try:
        r = await timed(
            "1_login",
            client.post(f"{BASE}/auth/login", json={"username": username, "password": STU_PW}),
        )
        r.raise_for_status()
        hdr = {"Authorization": f"Bearer {r.json()['access_token']}"}

        r = await timed("2_courses", client.get(f"{BASE}/learn/courses", headers=hdr))
        r.raise_for_status()
        r = await timed("3_path", client.get(f"{BASE}/learn/courses/{course_id}/path", headers=hdr))
        r.raise_for_status()
        r = await timed("4_lesson", client.get(f"{BASE}/learn/lessons/{lesson_id}", headers=hdr))
        r.raise_for_status()

        r = await timed(
            "5_start", client.post(f"{BASE}/testing/tests/{test_id}/attempts", headers=hdr)
        )
        r.raise_for_status()
        attempt = r.json()
        answers = []
        for q in attempt["questions"]:
            opts = q.get("options") or []
            if opts:
                resp = {
                    "selected_option_ids": [opts[0]["id"]],
                    "answer": True,
                    "text": "Load test answer.",
                }
            else:
                resp = {"answer": True, "text": "Load test answer sample sentence."}
            answers.append({"question_id": q["id"], "response": resp})

        r = await timed(
            "6_submit",
            client.post(
                f"{BASE}/testing/attempts/{attempt['attempt_id']}/submit",
                headers=hdr,
                json={"answers": answers},
            ),
        )
        r.raise_for_status()
        r = await timed("7_gamification", client.get(f"{BASE}/learn/gamification", headers=hdr))
        r.raise_for_status()
    except Exception as e:  # noqa: BLE001
        errors.append(f"{username}: {type(e).__name__}: {e}")


def pct(data: list[float], p: float) -> float:
    if not data:
        return 0.0
    s = sorted(data)
    k = min(len(s) - 1, int(round((p / 100) * (len(s) - 1))))
    return s[k]


async def main() -> None:
    limits = httpx.Limits(max_connections=N + 10, max_keepalive_connections=N + 10)
    async with httpx.AsyncClient(verify=False, timeout=60.0, limits=limits) as client:  # noqa: S501
        print(f"[setup] admin login + {N} kursant tayyorlanmoqda...")
        atok = await admin_token(client)
        names = await ensure_students(client, atok, N)
        course_id, lesson_id, test_id = await discover(client, names[0])

        print(f"[run] {N} kursant x {ROUNDS} raund bir vaqtda...")
        t0 = time.perf_counter()
        for _ in range(ROUNDS):
            await asyncio.gather(
                *(session(client, nm, course_id, lesson_id, test_id) for nm in names)
            )
        wall = time.perf_counter() - t0

    total_sessions = N * ROUNDS
    total_requests = sum(len(v) for v in timings.values())
    print("\n================= YUK SINOVI NATIJASI =================")
    print(f"Kursantlar (bir vaqtda): {N}   Raundlar: {ROUNDS}   Jami sessiya: {total_sessions}")
    print(f"Umumiy vaqt (wall):      {wall:.2f}s")
    print(f"Jami so'rov:             {total_requests}")
    rps = total_requests / wall
    sps = total_sessions / wall
    print(f"O'tkazuvchanlik:         {rps:.1f} req/s   |   {sps:.1f} sessiya/s")
    print(f"Xatolar:                 {len(errors)}")
    header = f"\n{'Bosqich':<16} {'N':>6} {'p50 ms':>9} {'p95 ms':>9} {'p99 ms':>9} {'max ms':>9}"
    print(header)
    for stage in sorted(timings):
        d = timings[stage]
        row = (
            f"{stage:<16} {len(d):>6} {statistics.median(d):>9.0f} "
            f"{pct(d, 95):>9.0f} {pct(d, 99):>9.0f} {max(d):>9.0f}"
        )
        print(row)
    if errors:
        print("\n--- XATO NAMUNALARI (max 10) ---")
        for e in errors[:10]:
            print(" ", e)
    print("======================================================")


if __name__ == "__main__":
    asyncio.run(main())
