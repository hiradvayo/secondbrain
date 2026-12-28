"""Database sessions, including the current-user setting that row-level security reads."""

from collections.abc import AsyncIterator
from functools import lru_cache
from uuid import UUID

from sqlalchemy import event, text
from sqlalchemy.ext.asyncio import (
    AsyncEngine,
    AsyncSession,
    async_sessionmaker,
    create_async_engine,
)
from sqlalchemy.orm import Session

from app.core.config import get_settings

SET_USER = text("SELECT set_config('app.user_id', :user_id, true)")


@lru_cache
def get_engine() -> AsyncEngine:
    url = get_settings().database_url.get_secret_value()
    return create_async_engine(url, pool_pre_ping=True, connect_args={"connect_timeout": 3})


@event.listens_for(Session, "after_begin")
def _apply_current_user(session, _transaction, connection) -> None:
    # The setting lasts one transaction, so it is applied to each new one.
    if user_id := session.info.get("user_id"):
        connection.execute(SET_USER, {"user_id": user_id})


async def set_current_user(session: AsyncSession, user_id: UUID) -> None:
    session.info["user_id"] = str(user_id)
    if session.in_transaction():
        await session.execute(SET_USER, {"user_id": str(user_id)})


async def get_session() -> AsyncIterator[AsyncSession]:
    async with async_sessionmaker(get_engine(), expire_on_commit=False)() as session:
        yield session
