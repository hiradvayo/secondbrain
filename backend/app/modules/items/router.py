from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Query

from app.modules.auth.dependencies import CurrentUser, Db
from app.modules.items import service
from app.modules.items.schemas import AnyItemType, ItemIn, ItemOut, ItemPage, ItemPatch

router = APIRouter(prefix="/items", tags=["items"])


@router.get("")
async def list_items(
    user: CurrentUser,
    db: Db,
    type: AnyItemType | None = None,
    tag: UUID | None = None,
    favorite: bool = False,
    cursor: Annotated[str | None, Query(max_length=200)] = None,
    limit: Annotated[int, Query(ge=1, le=100)] = 30,
) -> ItemPage:
    return await service.list_page(
        db, user.id, type=type, tag_id=tag, favorite=favorite, cursor=cursor, limit=limit
    )


@router.post("", status_code=201)
async def create_item(data: ItemIn, user: CurrentUser, db: Db) -> ItemOut:
    return await service.create(db, user.id, data)


@router.get("/{item_id}")
async def read_item(item_id: UUID, user: CurrentUser, db: Db) -> ItemOut:
    return await service.read(db, user.id, item_id)


@router.patch("/{item_id}")
async def update_item(item_id: UUID, data: ItemPatch, user: CurrentUser, db: Db) -> ItemOut:
    return await service.update(db, user.id, item_id, data)


@router.delete("/{item_id}", status_code=204)
async def delete_item(item_id: UUID, user: CurrentUser, db: Db) -> None:
    await service.remove(db, user.id, item_id)


@router.post("/{item_id}/view", status_code=204)
async def record_view(item_id: UUID, user: CurrentUser, db: Db) -> None:
    await service.viewed(db, user.id, item_id)
