"""Who is asking, and whether the request really came from our own pages."""

import hmac
from datetime import UTC, datetime, timedelta
from typing import Annotated
from urllib.parse import urlsplit

from fastapi import Depends, Request
from sqlalchemy.ext.asyncio import AsyncSession

from app.core.config import Settings, get_settings
from app.core.errors import APIError
from app.db.session import get_session, set_current_user
from app.models.account import User, UserSession
from app.modules.auth import repository, security

SESSION_COOKIE = "sb_session"
CSRF_COOKIE = "sb_csrf"
CSRF_HEADER = "X-CSRF-Token"
SAFE_METHODS = {"GET", "HEAD", "OPTIONS"}

Db = Annotated[AsyncSession, Depends(get_session)]


def verify_origin(request: Request, settings: Annotated[Settings, Depends(get_settings)]) -> None:
    """Browsers always send Origin on changing requests; another website cannot forge it."""
    if request.method in SAFE_METHODS:
        return
    origin = request.headers.get("origin", "").rstrip("/")
    allowed = {o.strip().rstrip("/") for o in settings.allowed_origins.split(",") if o.strip()}
    same_host = bool(origin) and urlsplit(origin).netloc == request.headers.get("host")
    if not same_host and origin not in allowed:
        raise APIError(403, "bad_origin", "This request did not come from the application.")


async def current_session(request: Request, db: Db) -> UserSession:
    token = request.cookies.get(SESSION_COOKIE)
    session = token and await repository.live_session(db, security.token_hash(token))
    if not session:
        raise APIError(401, "not_signed_in", "Sign in to continue.")

    if request.method not in SAFE_METHODS:
        sent = request.headers.get(CSRF_HEADER, "")
        if not hmac.compare_digest(sent.encode(), security.csrf_token(token).encode()):
            raise APIError(403, "bad_csrf", "Reload the page and try again.")

    await set_current_user(db, session.user_id)
    if datetime.now(UTC) - session.last_seen_at > timedelta(minutes=5):
        session.last_seen_at = datetime.now(UTC)
        await db.commit()
    return session


CurrentSession = Annotated[UserSession, Depends(current_session)]


def current_user(session: CurrentSession) -> User:
    return session.user


CurrentUser = Annotated[User, Depends(current_user)]


def admin_user(user: CurrentUser) -> User:
    if not user.is_admin:
        raise APIError(403, "admin_only", "Only an administrator can do this.")
    return user


AdminUser = Annotated[User, Depends(admin_user)]
