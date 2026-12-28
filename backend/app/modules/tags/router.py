from uuid import UUID

from fastapi import APIRouter
from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.errors import APIError
from app.models.library import Tag
from app.modules.auth.dependencies import CurrentUser, Db
from app.modules.tags import repository
from app.modules.tags.schemas import TagIn, TagOut, TagRef

router = APIRouter(prefix="/tags", tags=["tags"])


async def _save(db: AsyncSession) -> None:
    try:
        await db.commit()
    except IntegrityError as error:
        await db.rollback()
        raise APIError(409, "tag_exists", "You already have a tag with this name.") from error


async def _own(db: AsyncSession, user_id: UUID, tag_id: UUID) -> Tag:
    if tag := await repository.get(db, user_id, tag_id):
        return tag
    raise APIError(404, "not_found", "No such tag.")


@router.get("")
async def list_tags(user: CurrentUser, db: Db) -> list[TagOut]:
    return [
        TagOut(id=tag.id, name=tag.name, count=count)
        for tag, count in await repository.with_counts(db, user.id)
    ]


@router.post("", status_code=201)
async def create_tag(data: TagIn, user: CurrentUser, db: Db) -> TagRef:
    tag = Tag(user_id=user.id, name=data.name)
    db.add(tag)
    await _save(db)
    return TagRef.model_validate(tag)


@router.patch("/{tag_id}")
async def rename_tag(tag_id: UUID, data: TagIn, user: CurrentUser, db: Db) -> TagRef:
    tag = await _own(db, user.id, tag_id)
    tag.name = data.name
    await _save(db)
    return TagRef.model_validate(tag)


@router.delete("/{tag_id}", status_code=204)
async def delete_tag(tag_id: UUID, user: CurrentUser, db: Db) -> None:
    await db.delete(await _own(db, user.id, tag_id))
    await db.commit()
