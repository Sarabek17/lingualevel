"""Media DTO'lari."""

from __future__ import annotations

import uuid
from datetime import datetime

from pydantic import BaseModel, ConfigDict

from app.modules.media.models import MediaKind


class MediaOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: uuid.UUID
    kind: MediaKind
    original_name: str
    content_type: str
    size_bytes: int
    created_at: datetime
