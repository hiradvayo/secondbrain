import asyncio
import logging

from redis.asyncio import Redis
from sqlalchemy import text

from app.core.config import Settings
from app.db.session import get_engine
from app.modules.health.schemas import CheckStatus, Readiness
from app.providers.llm import ollama

logger = logging.getLogger(__name__)


async def check_database() -> bool:
    try:
        async with get_engine().connect() as connection:
            # Fails if the migration that enables pgvector has not run.
            await connection.execute(text("SELECT '[1]'::vector"))
    except Exception:
        logger.warning("Database check failed", exc_info=True)
        return False
    return True


async def check_queue(settings: Settings) -> bool:
    client = Redis.from_url(
        settings.redis_url.get_secret_value(), socket_connect_timeout=2, socket_timeout=2
    )
    try:
        await client.ping()
    except Exception:
        logger.warning("Redis check failed", exc_info=True)
        return False
    finally:
        await client.aclose()
    return True


def _status(passed: bool) -> CheckStatus:
    return "ok" if passed else "unavailable"


async def readiness(settings: Settings) -> Readiness:
    database, queue, ai = await asyncio.gather(
        check_database(),
        check_queue(settings),
        ollama.is_model_available(settings.ollama_base_url, settings.ollama_model),
    )
    return Readiness(
        status=_status(database and queue),
        database=_status(database),
        queue=_status(queue),
        ai=_status(ai),
    )
