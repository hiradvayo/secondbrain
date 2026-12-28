"""Fixed-window counters in Redis. If Redis is down the request fails: it is never unlimited."""

import hashlib

from redis.asyncio import Redis

from app.core.errors import APIError


async def limit(redis: Redis, name: str, subject: str, *, attempts: int, seconds: int) -> None:
    # Subjects (email addresses, IP addresses) are hashed so Redis never holds them in clear.
    key = f"limit:{name}:{hashlib.sha256(subject.encode()).hexdigest()}"
    async with redis.pipeline(transaction=True) as pipeline:
        pipeline.set(key, 0, ex=seconds, nx=True)
        pipeline.incr(key)
        pipeline.ttl(key)
        _, count, ttl = await pipeline.execute()
    if count > attempts:
        raise APIError(
            429,
            "too_many_attempts",
            "Too many attempts. Try again later.",
            headers={"Retry-After": str(max(ttl, 1))},
        )
