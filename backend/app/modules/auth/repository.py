"""SQL for accounts. Every query about a user's own records takes that user's id."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import delete, func, select
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.account import Invite, User, UserSession


async def user_by_email(db: AsyncSession, email: str) -> User | None:
    return await db.scalar(select(User).where(User.email == email))


async def live_session(db: AsyncSession, token_hash: str) -> UserSession | None:
    return await db.scalar(
        select(UserSession).where(
            UserSession.token_hash == token_hash, UserSession.expires_at > func.now()
        )
    )


async def live_sessions_of(db: AsyncSession, user_id: UUID) -> list[UserSession]:
    query = (
        select(UserSession)
        .where(UserSession.user_id == user_id, UserSession.expires_at > func.now())
        .order_by(UserSession.last_seen_at.desc())
    )
    return list(await db.scalars(query))


async def delete_session(db: AsyncSession, user_id: UUID, session_id: UUID) -> bool:
    result = await db.execute(
        delete(UserSession)
        .where(UserSession.user_id == user_id, UserSession.id == session_id)
        .returning(UserSession.id)
    )
    return result.first() is not None


async def delete_other_sessions(db: AsyncSession, user_id: UUID, keep: UUID) -> None:
    await db.execute(
        delete(UserSession).where(UserSession.user_id == user_id, UserSession.id != keep)
    )


async def delete_expired_sessions(db: AsyncSession, user_id: UUID, now: datetime) -> None:
    await db.execute(
        delete(UserSession).where(UserSession.user_id == user_id, UserSession.expires_at <= now)
    )


async def open_invite_for_update(db: AsyncSession, token_hash: str) -> Invite | None:
    """Locks the row, so two people cannot use one invitation at the same moment."""
    return await db.scalar(
        select(Invite)
        .where(
            Invite.token_hash == token_hash,
            Invite.used_at.is_(None),
            Invite.expires_at > func.now(),
        )
        .with_for_update()
    )
