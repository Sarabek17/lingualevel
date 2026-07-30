"""Barcha ORM modellarini import qiladi — Base.metadata to'liq bo'lishi uchun.

Alembic (autogenerate) va create_all shu modulni import qiladi. Yangi model
qo'shsangiz, uning modulini shu yerga qo'shing.
"""

from __future__ import annotations

# noqa: F401 — importlar yon ta'sir uchun (jadvallarni ro'yxatga olish)
from app.modules.analytics import models as _analytics  # noqa: F401
from app.modules.content import models as _content  # noqa: F401
from app.modules.media import models as _media  # noqa: F401
from app.modules.notifications import models as _notifications  # noqa: F401
from app.modules.path import models as _path  # noqa: F401
from app.modules.speaking import models as _speaking  # noqa: F401
from app.modules.testing import models as _testing  # noqa: F401
from app.modules.users import models as _users  # noqa: F401
from app.modules.vocab import models as _vocab  # noqa: F401
from app.modules.writing import models as _writing  # noqa: F401

from app.core.db import Base  # noqa: E402

metadata = Base.metadata
