from fastapi import FastAPI

from app.core.config import get_settings
from app.core.errors import register_error_handlers
from app.modules.health.router import router as health_router

API_PREFIX = "/api/v1"


def create_app() -> FastAPI:
    # Interactive API docs are for development only.
    show_docs = get_settings().environment != "production"
    app = FastAPI(
        title="SecondBrain API",
        version="0.1.0",
        docs_url="/api/docs" if show_docs else None,
        redoc_url=None,
        openapi_url="/api/openapi.json" if show_docs else None,
    )
    register_error_handlers(app)
    app.include_router(health_router, prefix=API_PREFIX)
    return app


app = create_app()
