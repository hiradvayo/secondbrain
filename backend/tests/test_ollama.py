import asyncio

import httpx
import pytest

from app.providers.llm import ollama


def use_transport(monkeypatch: pytest.MonkeyPatch, handler) -> None:
    real_client = httpx.AsyncClient

    def client_with_fake_network(**kwargs):
        return real_client(transport=httpx.MockTransport(handler), **kwargs)

    monkeypatch.setattr(ollama.httpx, "AsyncClient", client_with_fake_network)


def installed(*names: str):
    return lambda _: httpx.Response(200, json={"models": [{"name": name} for name in names]})


def available(model: str) -> bool:
    return asyncio.run(ollama.is_model_available("http://ollama.test", model))


def test_installed_model(monkeypatch) -> None:
    use_transport(monkeypatch, installed("qwen2.5:14b", "nomic-embed-text:latest"))
    assert available("qwen2.5:14b") is True


def test_missing_model(monkeypatch) -> None:
    use_transport(monkeypatch, installed("nomic-embed-text:latest"))
    assert available("qwen2.5:14b") is False


def test_server_down(monkeypatch) -> None:
    def refuse(request: httpx.Request):
        raise httpx.ConnectError("refused", request=request)

    use_transport(monkeypatch, refuse)
    assert available("qwen2.5:14b") is False
