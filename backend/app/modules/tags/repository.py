"""SQL for tags. Every function takes the owner's id."""

from collections import defaultdict
from uuid import UUID

from sqlalchemy import delete, func, select
from sqlalchemy.dialects.postgresql import insert
from sqlalchemy.ext.asyncio import AsyncSession

from app.models.library import ItemTag, Tag


async def with_counts(db: AsyncSession, user_id: UUID) -> list[tuple[Tag, int]]:
    query = (
        select(Tag, func.count(ItemTag.item_id))
        .outerjoin(ItemTag, ItemTag.tag_id == Tag.id)
        .where(Tag.user_id == user_id)
        .group_by(Tag.id)
        .order_by(func.lower(Tag.name))
    )
    return [(tag, count) for tag, count in await db.execute(query)]


async def get(db: AsyncSession, user_id: UUID, tag_id: UUID) -> Tag | None:
    return await db.scalar(select(Tag).where(Tag.user_id == user_id, Tag.id == tag_id))


async def of_items(db: AsyncSession, user_id: UUID, item_ids: list[UUID]) -> dict[UUID, list[Tag]]:
    query = (
        select(ItemTag.item_id, Tag)
        .join(Tag, Tag.id == ItemTag.tag_id)
        .where(ItemTag.user_id == user_id, ItemTag.item_id.in_(item_ids))
        .order_by(func.lower(Tag.name))
    )
    tags: dict[UUID, list[Tag]] = defaultdict(list)
    for item_id, tag in await db.execute(query):
        tags[item_id].append(tag)
    return tags


async def set_for_item(db: AsyncSession, user_id: UUID, item_id: UUID, names: list[str]) -> None:
    """Replaces an item's tags. Names match without regard to case; missing tags are created,
    and tags this leaves on no item are removed."""
    removed = await db.scalars(
        delete(ItemTag)
        .where(ItemTag.user_id == user_id, ItemTag.item_id == item_id)
        .returning(ItemTag.tag_id)
    )
    before = list(removed)
    if names:
        await _attach(db, user_id, item_id, names)
    await db.flush()
    await delete_unused(db, user_id, before)


async def delete_unused(db: AsyncSession, user_id: UUID, tag_ids: list[UUID]) -> None:
    """Removes those of the given tags that no item carries any more."""
    in_use = select(ItemTag.tag_id).where(ItemTag.user_id == user_id)
    await db.execute(
        delete(Tag).where(Tag.user_id == user_id, Tag.id.in_(tag_ids), Tag.id.not_in(in_use))
    )


async def _attach(db: AsyncSession, user_id: UUID, item_id: UUID, names: list[str]) -> None:
    await db.execute(
        insert(Tag)
        .values([{"user_id": user_id, "name": name} for name in names])
        .on_conflict_do_nothing()
    )
    wanted = [func.lower(name) for name in names]
    ids = await db.scalars(
        select(Tag.id).where(Tag.user_id == user_id, func.lower(Tag.name).in_(wanted))
    )
    db.add_all([ItemTag(user_id=user_id, item_id=item_id, tag_id=tag_id) for tag_id in ids])
