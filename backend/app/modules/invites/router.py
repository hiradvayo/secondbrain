from uuid import UUID

from fastapi import APIRouter

from app.modules.auth.dependencies import AdminUser, Db
from app.modules.invites import service
from app.modules.invites.schemas import InviteIn, InviteOut, NewInviteOut

router = APIRouter(prefix="/invites", tags=["invites"])


@router.get("")
async def list_invites(admin: AdminUser, db: Db) -> list[InviteOut]:
    return [InviteOut.model_validate(i) for i in await service.list_of(db, admin.id)]


@router.post("", status_code=201)
async def create_invite(data: InviteIn, admin: AdminUser, db: Db) -> NewInviteOut:
    invite, token = await service.create(db, created_by=admin.id, email=data.email)
    return NewInviteOut(**InviteOut.model_validate(invite).model_dump(), token=token)


@router.delete("/{invite_id}", status_code=204)
async def revoke_invite(invite_id: UUID, admin: AdminUser, db: Db) -> None:
    await service.revoke(db, admin.id, invite_id)
