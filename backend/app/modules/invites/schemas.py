from datetime import datetime
from uuid import UUID

from pydantic import BaseModel, ConfigDict

from app.modules.auth.schemas import Email


class InviteIn(BaseModel):
    email: Email | None = None  # leave empty to let anyone holding the link register


class InviteOut(BaseModel):
    model_config = ConfigDict(from_attributes=True)

    id: UUID
    email: str | None
    is_admin: bool
    created_at: datetime
    expires_at: datetime
    used_at: datetime | None


class NewInviteOut(InviteOut):
    token: str  # shown once; only its hash is stored
