from typing import Annotated
from uuid import UUID

from fastapi import APIRouter, Depends, Request, Response
from redis.asyncio import Redis

from app.core.config import get_settings
from app.core.errors import APIError
from app.core.rate_limit import limit
from app.core.redis import get_redis
from app.modules.auth import repository, security, service
from app.modules.auth.dependencies import (
    CSRF_COOKIE,
    SESSION_COOKIE,
    CurrentSession,
    CurrentUser,
    Db,
)
from app.modules.auth.schemas import (
    DeleteAccountIn,
    LoginIn,
    PasswordIn,
    ProfileIn,
    RegisterIn,
    SessionOut,
    UserOut,
)

router = APIRouter(prefix="/auth", tags=["auth"])

Cache = Annotated[Redis, Depends(get_redis)]


def _client(request: Request) -> str:
    return request.client.host if request.client else "unknown"


def _secure(request: Request) -> bool:
    mode = get_settings().cookie_secure
    return request.url.scheme == "https" if mode == "auto" else mode == "true"


def _set_cookies(request: Request, response: Response, token: str) -> None:
    common = {
        "max_age": get_settings().session_days * 86400,
        "path": "/",
        "samesite": "lax",
        "secure": _secure(request),
    }
    response.set_cookie(SESSION_COOKIE, token, httponly=True, **common)
    # Readable by our scripts, which send it back in a header.
    response.set_cookie(CSRF_COOKIE, security.csrf_token(token), httponly=False, **common)


def _clear_cookies(response: Response) -> None:
    response.delete_cookie(SESSION_COOKIE, path="/")
    response.delete_cookie(CSRF_COOKIE, path="/")


@router.post("/register", status_code=201)
async def register(
    data: RegisterIn, request: Request, response: Response, db: Db, redis: Cache
) -> UserOut:
    await limit(redis, "register", _client(request), attempts=10, seconds=3600)
    user = await service.register(db, data)
    token = await service.start_session(db, user, request.headers.get("user-agent", ""))
    _set_cookies(request, response, token)
    return UserOut.model_validate(user)


@router.post("/login")
async def login(
    data: LoginIn, request: Request, response: Response, db: Db, redis: Cache
) -> UserOut:
    await limit(redis, "login-ip", _client(request), attempts=30, seconds=900)
    await limit(redis, "login-email", data.email, attempts=10, seconds=900)
    user = await service.authenticate(db, data)
    token = await service.start_session(db, user, request.headers.get("user-agent", ""))
    _set_cookies(request, response, token)
    return UserOut.model_validate(user)


@router.post("/logout", status_code=204)
async def logout(session: CurrentSession, response: Response, db: Db) -> None:
    await repository.delete_session(db, session.user_id, session.id)
    await db.commit()
    _clear_cookies(response)


@router.get("/me")
async def me(user: CurrentUser) -> UserOut:
    return UserOut.model_validate(user)


@router.patch("/me")
async def update_me(data: ProfileIn, user: CurrentUser, db: Db) -> UserOut:
    user.display_name = data.display_name
    await db.commit()
    return UserOut.model_validate(user)


@router.delete("/me", status_code=204)
async def delete_me(
    data: DeleteAccountIn, user: CurrentUser, response: Response, db: Db, redis: Cache
) -> None:
    await limit(redis, "password", str(user.id), attempts=10, seconds=900)
    await service.delete_account(db, user, data.password)
    _clear_cookies(response)


@router.post("/password", status_code=204)
async def change_password(data: PasswordIn, session: CurrentSession, db: Db, redis: Cache) -> None:
    await limit(redis, "password", str(session.user_id), attempts=10, seconds=900)
    await service.change_password(db, session, data)


@router.get("/sessions")
async def sessions(current: CurrentSession, db: Db) -> list[SessionOut]:
    return [
        SessionOut(
            id=s.id,
            user_agent=s.user_agent,
            created_at=s.created_at,
            last_seen_at=s.last_seen_at,
            current=s.id == current.id,
        )
        for s in await repository.live_sessions_of(db, current.user_id)
    ]


@router.delete("/sessions/{session_id}", status_code=204)
async def revoke_session(session_id: UUID, current: CurrentSession, db: Db) -> None:
    # Someone else's session id looks exactly like one that does not exist.
    if not await repository.delete_session(db, current.user_id, session_id):
        raise APIError(404, "not_found", "No such session.")
    await db.commit()
