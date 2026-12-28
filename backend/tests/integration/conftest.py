"""These tests use a real PostgreSQL and Redis. See README, "Develop"."""

import os
import uuid

import pytest
from alembic import command
from alembic.config import Config
from fastapi.testclient import TestClient

from app.core.config import get_settings
from app.db.session import get_engine
from app.main import create_app
from app.modules.auth.dependencies import CSRF_COOKIE, CSRF_HEADER

ORIGIN = "http://testserver"
PASSWORD = "correct-horse-battery"


@pytest.fixture(scope="session")
def database_env():
    owner = os.environ.get("TEST_DATABASE_OWNER_URL")
    if not owner:
        if os.environ.get("CI"):
            pytest.fail("Integration tests must run in CI: TEST_DATABASE_OWNER_URL is not set.")
        pytest.skip("No test database. See README.")

    password = "test-app-password"
    app_url = owner.replace(owner.split("//", 1)[1].split("@", 1)[0], f"secondbrain_app:{password}")
    previous = dict(os.environ)
    os.environ.update(
        DATABASE_URL=app_url,
        MIGRATION_DATABASE_URL=owner,
        APP_DB_PASSWORD=password,
        REDIS_URL=os.environ["TEST_REDIS_URL"],
    )
    get_settings.cache_clear()
    get_engine.cache_clear()

    from app.cli import set_db_role_password

    command.upgrade(Config("alembic.ini"), "head")
    set_db_role_password()
    yield {"owner": owner.replace("+psycopg", ""), "app": app_url.replace("+psycopg", "")}

    os.environ.clear()
    os.environ.update(previous)
    get_settings.cache_clear()
    get_engine.cache_clear()


@pytest.fixture
def clean(database_env):
    """An empty database and no rate-limit counters."""
    import psycopg
    import redis

    with psycopg.connect(database_env["owner"], autocommit=True) as connection:
        connection.execute("TRUNCATE users, invites CASCADE")
    redis.Redis.from_url(os.environ["REDIS_URL"]).flushdb()
    get_engine.cache_clear()
    return database_env


class Browser:
    """A test client that behaves like our pages: same origin, CSRF header on changes."""

    def __init__(self, client: TestClient) -> None:
        self.client = client

    def request(self, method: str, path: str, *, csrf=True, origin=ORIGIN, **kwargs):
        headers = {"Origin": origin} if origin else {}
        token = self.client.cookies.get(CSRF_COOKIE)
        if csrf and token:
            headers[CSRF_HEADER] = token
        return self.client.request(method, f"/api/v1{path}", headers=headers, **kwargs)


@pytest.fixture
def browsers(clean):
    """Returns a factory; each browser has its own cookies."""
    opened: list[TestClient] = []

    def open_browser() -> Browser:
        client = TestClient(create_app()).__enter__()
        opened.append(client)
        return Browser(client)

    yield open_browser
    for client in opened:
        client.__exit__(None, None, None)


@pytest.fixture
def make_invite(clean):
    from app.modules.auth.security import new_token, token_hash

    def make(*, email: str | None = None, admin: bool = False, days: int = 1) -> str:
        import psycopg

        token = new_token()
        with psycopg.connect(clean["owner"], autocommit=True) as connection:
            connection.execute(
                "INSERT INTO invites (token_hash, email, is_admin, expires_at) "
                "VALUES (%s, %s, %s, now() + make_interval(days => %s))",
                (token_hash(token), email, admin, days),
            )
        return token

    return make


@pytest.fixture
def signed_up(browsers, make_invite):
    def sign_up(*, admin: bool = False) -> tuple[Browser, dict]:
        browser = browsers()
        email = f"{uuid.uuid4().hex[:10]}@example.com"
        response = browser.request(
            "POST",
            "/auth/register",
            json={
                "invite": make_invite(admin=admin),
                "email": email,
                "password": PASSWORD,
                "display_name": "Test",
            },
        )
        assert response.status_code == 201, response.text
        return browser, response.json()

    return sign_up
