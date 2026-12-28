"""SQL for items. Every function takes the owner's id; row-level security backs this up."""

from datetime import datetime
from uuid import UUID

from sqlalchemy import func, select, tuple_, update
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.library import Item, ItemTag


async def get(db: AsyncSession, user_id: UUID, item_id: UUID) -> Item | None:
    return await db.scalar(select(Item).where(Item.user_id == user_id, Item.id == item_id))


async def page(
    db: AsyncSession,
    user_id: UUID,
    *,
    type: str | None,
    tag_id: UUID | None,
    favorite: bool,
    after: tuple[datetime, UUID] | None,
    limit: int,
) -> list[Item]:
    """Newest change first. `after` is the last row of the previous page."""
    query = select(Item).where(Item.user_id == user_id)
    if type:
        query = query.where(Item.type == type)
    if tag_id:
        query = query.where(
            Item.id.in_(
                select(ItemTag.item_id).where(ItemTag.user_id == user_id, ItemTag.tag_id == tag_id)
            )
        )
    if favorite:
        query = query.where(Item.is_favorite)
    if after:
        query = query.where(tuple_(Item.updated_at, Item.id) < after)
    query = query.order_by(Item.updated_at.desc(), Item.id.desc()).limit(limit)
    return list(await db.scalars(query))


async def mark_viewed(db: AsyncSession, user_id: UUID, item_id: UUID) -> bool:
    result = await db.execute(
        update(Item)
        .where(Item.user_id == user_id, Item.id == item_id)
        .values(last_viewed_at=func.now())
        .returning(Item.id)
    )
    return result.first() is not None
