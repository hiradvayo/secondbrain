from typing import Annotated

from fastapi import APIRouter, Depends, Response

from app.core.config import Settings, get_settings
from app.modules.health import service
from app.modules.health.schemas import Liveness, Readiness

router = APIRouter(prefix="/health", tags=["health"])


@router.get("/live")
async def live() -> Liveness:
    return Liveness()


@router.get("/ready", responses={503: {"model": Readiness}})
async def ready(
    response: Response, settings: Annotated[Settings, Depends(get_settings)]
) -> Readiness:
    result = await service.readiness(settings)
    if result.status != "ok":
        response.status_code = 503
    return result
