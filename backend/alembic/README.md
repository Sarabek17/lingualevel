# Migratsiyalar

**Dev (tez boshlash):** `python -m scripts.init_db` — barcha jadvallarni create_all bilan yaratadi.

**Prod (versiyalangan migratsiya):**

```bash
# Birinchi marta sxemani generatsiya qilish (bo'sh DB ga ulanib):
alembic revision --autogenerate -m "initial schema"
alembic upgrade head

# Keyingi o'zgarishlar:
alembic revision --autogenerate -m "add X"
alembic upgrade head
```

`versions/` papkasi hozircha bo'sh — birinchi migratsiya autogenerate bilan
yaratiladi (DB ulanishi kerak). Model o'zgarganда yangi migratsiya generatsiya qiling.
