"""Rules for accounts and sessions."""

from datetime import UTC, datetime, timedelta

from sqlalchemy.exc import IntegrityError
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import get_settings
from app.core.errors import APIError
from app.models.account import User, UserSession
from app.modules.auth import repository, security
from app.modules.auth.schemas import LoginIn, PasswordIn, RegisterIn

BAD_CREDENTIALS = APIError(401, "bad_credentials", "Wrong email or password.")


def _now() -> datetime:
    return datetime.now(UTC)


async def start_session(db: AsyncSession, user: User, user_agent: str) -> str:
    """Creates a session and returns its token, which exists only in the user's cookie."""
    await repository.delete_expired_sessions(db, user.id, _now())
    token = security.new_token()
    db.add(
        UserSession(
            user_id=user.id,
            token_hash=security.token_hash(token),
            user_agent=user_agent[:200],
            expires_at=_now() + timedelta(days=get_settings().session_days),
        )
    )
    await db.commit()
    return token


async def register(db: AsyncSession, data: RegisterIn) -> User:
    invite = await repository.open_invite_for_update(db, security.token_hash(data.invite))
    if invite is None or (invite.email and invite.email != data.email):
        raise APIError(403, "invalid_invite", "This invitation is not valid for this address.")

    user = User(
        email=data.email,
        password_hash=security.hash_password(data.password),
        display_name=data.display_name,
        is_admin=invite.is_admin,
    )
    db.add(user)
    try:
        await db.flush()
    except IntegrityError as error:
        await db.rollback()
        raise APIError(409, "email_taken", "An account with this email exists.") from error
    invite.used_at, invite.used_by = _now(), user.id
    await db.commit()
    return user


async def authenticate(db: AsyncSession, data: LoginIn) -> User:
    user = await repository.user_by_email(db, data.email)
    if not security.verify_password(user and user.password_hash, data.password):
        raise BAD_CREDENTIALS
    return user


async def change_password(db: AsyncSession, current: UserSession, data: PasswordIn) -> None:
    user = current.user
    if not security.verify_password(user.password_hash, data.current_password):
        raise APIError(403, "wrong_password", "The current password is wrong.")
    user.password_hash = security.hash_password(data.new_password)
    await repository.delete_other_sessions(db, user.id, keep=current.id)
    await db.commit()


async def delete_account(db: AsyncSession, user: User, password: str) -> None:
    if not security.verify_password(user.password_hash, password):
        raise APIError(403, "wrong_password", "The password is wrong.")
    await db.delete(user)  # the database removes everything the user owns
    await db.commit()
