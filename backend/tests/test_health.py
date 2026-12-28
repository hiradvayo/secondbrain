import pytest
from fastapi.testclient import TestClient

from app.modules.health import service


def fake_checks(monkeypatch: pytest.MonkeyPatch, *, database: bool, queue: bool, ai: bool):
    async def check_database() -> bool:
        return database

    async def check_queue(_) -> bool:
        return queue

    async def is_model_available(*_args, **_kwargs) -> bool:
        return ai

    monkeypatch.setattr(service, "check_database", check_database)
    monkeypatch.setattr(service, "check_queue", check_queue)
    monkeypatch.setattr(service.ollama, "is_model_available", is_model_available)


def test_live(client: TestClient) -> None:
    response = client.get("/api/v1/health/live")
    assert response.status_code == 200
    assert response.json() == {"status": "ok"}


@pytest.mark.parametrize(
    ("database", "queue", "ai", "expected_status"),
    [
        (True, True, True, 200),
        (True, True, False, 200),  # a missing AI model must not take the app down
        (False, True, True, 503),
        (True, False, True, 503),
    ],
)
def test_ready(client, monkeypatch, database, queue, ai, expected_status) -> None:
    fake_checks(monkeypatch, database=database, queue=queue, ai=ai)

    response = client.get("/api/v1/health/ready")

    assert response.status_code == expected_status
    assert response.json()["ai"] == ("ok" if ai else "unavailable")


def test_errors_use_problem_json(client: TestClient) -> None:
    response = client.get("/api/v1/nothing-here")
    assert response.status_code == 404
    assert response.headers["content-type"] == "application/problem+json"
    assert response.json()["title"] == "Not Found"
