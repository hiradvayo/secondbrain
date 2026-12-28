from functools import lru_cache
from typing import Literal

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """All configuration comes from environment variables. Nothing is hardcoded."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: Literal["development", "production", "test"] = "development"

    # Required: there is deliberately no default, so a missing value fails at startup.
    database_url: SecretStr
    redis_url: SecretStr

    llm_provider: Literal["ollama"] = "ollama"
    ollama_base_url: str = "http://host.docker.internal:11434"
    ollama_model: str = "qwen2.5:14b"


@lru_cache
def get_settings() -> Settings:
    return Settings()
