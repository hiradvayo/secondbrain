from datetime import UTC, datetime, timedelta
from uuid import UUID

from sqlalchemy import select
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import APIError
from app.models.account import Invite
from app.modules.auth import security


async def create(
    db: AsyncSession, *, created_by: UUID | None, email: str | None, is_admin: bool = False
) -> tuple[Invite, str]:
    token = security.new_token()
    invite = Invite(
        token_hash=security.token_hash(token),
        email=email,
        is_admin=is_admin,
        created_by=created_by,
        expires_at=datetime.now(UTC) + timedelta(days=get_settings().invite_days),
    )
    db.add(invite)
    await db.commit()
    await db.refresh(invite)
    return invite, token


async def list_of(db: AsyncSession, admin_id: UUID) -> list[Invite]:
    query = select(Invite).where(Invite.created_by == admin_id).order_by(Invite.created_at.desc())
    return list(await db.scalars(query.limit(100)))


async def revoke(db: AsyncSession, admin_id: UUID, invite_id: UUID) -> None:
    invite = await db.get(Invite, invite_id)
    if invite is None or invite.created_by != admin_id or invite.used_at is not None:
        raise APIError(404, "not_found", "No such open invitation.")
    await db.delete(invite)
    await db.commit()
