from functools import lru_cache
from typing import Literal

from pydantic import SecretStr
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """All configuration comes from environment variables. Nothing is hardcoded."""

    model_config = SettingsConfigDict(env_file=".env", extra="ignore")

    environment: Literal["development", "production", "test"] = "development"

    # Required: there is deliberately no default, so a missing value fails at startup.
    database_url: SecretStr  # the restricted application role
    redis_url: SecretStr

    # Only the migration step gets these: the owner connection and the application role's password.
    migration_database_url: SecretStr | None = None
    app_db_password: SecretStr | None = None

    session_days: int = 30
    invite_days: int = 7
    # "auto" marks cookies Secure when the request arrived over HTTPS.
    cookie_secure: Literal["auto", "true", "false"] = "auto"
    # Extra browser origins, comma separated, for setups where a proxy rewrites the Host header.
    allowed_origins: str = ""
    # The address people open; used in invitation links printed by the command line.
    public_url: str = "http://localhost:8080"

    llm_provider: Literal["ollama"] = "ollama"
    ollama_base_url: str = "http://host.docker.internal:11434"
    ollama_model: str = "qwen2.5:14b"


@lru_cache
def get_settings() -> Settings:
    return Settings()
