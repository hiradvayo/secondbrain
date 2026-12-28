"""Local AI through Ollama. Phase 8 adds text generation to this module."""

import httpx


async def is_model_available(base_url: str, model: str, *, request_timeout: float = 2.0) -> bool:
    """True when the Ollama server answers and has the configured model installed."""
    try:
        async with httpx.AsyncClient(base_url=base_url, timeout=request_timeout) as client:
            response = await client.get("/api/tags")
            response.raise_for_status()
            installed = {entry["name"] for entry in response.json()["models"]}
    except httpx.HTTPError, KeyError, ValueError:
        return False
    return model in installed
