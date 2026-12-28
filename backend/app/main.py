from fastapi import APIRouter, Depends, FastAPI

from app.core.config import get_settings
from app.core.errors import register_error_handlers
from app.modules.auth.dependencies import verify_origin
from app.modules.auth.router import router as auth_router
from app.modules.health.router import router as health_router
from app.modules.invites.router import router as invites_router
from app.modules.items.router import router as items_router
from app.modules.tags.router import router as tags_router

API_PREFIX = "/api/v1"


def create_app() -> FastAPI:
    # Interactive API docs are for development only.
    show_docs = get_settings().environment != "production"
    app = FastAPI(
        title="SecondBrain API",
        version="0.3.0",
        docs_url="/api/docs" if show_docs else None,
        redoc_url=None,
        openapi_url="/api/openapi.json" if show_docs else None,
    )
    register_error_handlers(app)
    # Every changing request must come from our own origin.
    api = APIRouter(prefix=API_PREFIX, dependencies=[Depends(verify_origin)])
    for router in (health_router, auth_router, invites_router, items_router, tags_router):
        api.include_router(router)
    app.include_router(api)
    return app


app = create_app()
