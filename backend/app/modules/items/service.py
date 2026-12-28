"""Rules for library items."""

import base64
import binascii
import re
from datetime import UTC, datetime
from uuid import UUID

from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import APIError
from app.models.library import Item
from app.modules.items import repository
from app.modules.items.schemas import ItemIn, ItemOut, ItemPage, ItemPatch, ItemSummary
from app.modules.tags import repository as tags
from app.modules.tags.schemas import TagRef

NOT_FOUND = APIError(404, "not_found", "No such item.")

# Columns that are stored as NULL when empty.
NULLABLE = ("source_url", "source_author")
# Changing only these does not count as editing the item.
NOT_AN_EDIT = {"is_favorite"}


def excerpt(item: Item, length: int = 180) -> str:
    """The description, or the start of the text without Markdown punctuation."""
    text = item.description or item.content[: length * 3]
    text = re.sub(r"\[([^\]]*)\]\([^)]*\)", r"\1", text)  # links keep their words
    text = re.sub(r"(?m)^\s*(#{1,6}|>|[-*+]|\d+\.)\s+", "", text)
    text = re.sub(r"[*_`~]+|\\(?=\W)", "", text)
    return " ".join(text.split())[:length]


def _summary(item: Item, item_tags: list) -> dict:
    return {
        "id": item.id,
        "type": item.type,
        "title": item.title,
        "excerpt": excerpt(item),
        "source_url": item.source_url or "",
        "is_favorite": item.is_favorite,
        "tags": [TagRef.model_validate(tag) for tag in item_tags],
        "created_at": item.created_at,
        "updated_at": item.updated_at,
    }


async def _full(db: AsyncSession, item: Item) -> ItemOut:
    item_tags = await tags.of_items(db, item.user_id, [item.id])
    return ItemOut(
        **_summary(item, item_tags.get(item.id, [])),
        description=item.description,
        content=item.content,
        source_author=item.source_author or "",
    )


def _check(item: Item) -> None:
    if item.type == "link" and not item.source_url:
        raise APIError(422, "link_needs_url", "A link needs a web address.")


async def _own(db: AsyncSession, user_id: UUID, item_id: UUID) -> Item:
    if item := await repository.get(db, user_id, item_id):
        return item
    raise NOT_FOUND


def encode_cursor(item: Item) -> str:
    return base64.urlsafe_b64encode(f"{item.updated_at.isoformat()}|{item.id}".encode()).decode()


def decode_cursor(cursor: str) -> tuple[datetime, UUID]:
    try:
        when, item_id = base64.urlsafe_b64decode(cursor.encode()).decode().split("|")
        return datetime.fromisoformat(when), UUID(item_id)
    except (ValueError, binascii.Error) as error:
        raise APIError(422, "invalid_request", "That page marker is not valid.") from error


async def list_page(
    db: AsyncSession,
    user_id: UUID,
    *,
    type: str | None,
    tag_id: UUID | None,
    favorite: bool,
    cursor: str | None,
    limit: int,
) -> ItemPage:
    rows = await repository.page(
        db,
        user_id,
        type=type,
        tag_id=tag_id,
        favorite=favorite,
        after=decode_cursor(cursor) if cursor else None,
        limit=limit + 1,  # one extra shows whether there is another page
    )
    shown = rows[:limit]
    item_tags = await tags.of_items(db, user_id, [item.id for item in shown])
    return ItemPage(
        items=[ItemSummary(**_summary(item, item_tags.get(item.id, []))) for item in shown],
        next_cursor=encode_cursor(shown[-1]) if len(rows) > limit else None,
    )


async def read(db: AsyncSession, user_id: UUID, item_id: UUID) -> ItemOut:
    return await _full(db, await _own(db, user_id, item_id))


async def create(db: AsyncSession, user_id: UUID, data: ItemIn) -> ItemOut:
    values = data.model_dump(exclude={"tags"})
    for field in NULLABLE:
        values[field] = values[field] or None
    item = Item(user_id=user_id, **values)
    _check(item)
    db.add(item)
    await db.flush()
    await tags.set_for_item(db, user_id, item.id, data.tags)
    await db.commit()
    await db.refresh(item)
    return await _full(db, item)


async def update(db: AsyncSession, user_id: UUID, item_id: UUID, data: ItemPatch) -> ItemOut:
    item = await _own(db, user_id, item_id)
    changes = data.model_dump(exclude_unset=True)
    names = changes.pop("tags", None)
    for field, value in changes.items():
        setattr(item, field, value or None if field in NULLABLE else value)
    _check(item)
    if names is not None:
        await tags.set_for_item(db, user_id, item.id, names)
    if set(data.model_fields_set) - NOT_AN_EDIT:
        item.updated_at = datetime.now(UTC)
    await db.commit()
    return await _full(db, item)


async def remove(db: AsyncSession, user_id: UUID, item_id: UUID) -> None:
    item = await _own(db, user_id, item_id)
    used = [tag.id for tag in (await tags.of_items(db, user_id, [item_id])).get(item_id, [])]
    await db.delete(item)
    await db.flush()
    await tags.delete_unused(db, user_id, used)
    await db.commit()


async def viewed(db: AsyncSession, user_id: UUID, item_id: UUID) -> None:
    if not await repository.mark_viewed(db, user_id, item_id):
        raise NOT_FOUND
    await db.commit()
