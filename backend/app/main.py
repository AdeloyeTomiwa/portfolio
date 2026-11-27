import logging

from fastapi import FastAPI, Request, status
from fastapi.middleware.cors import CORSMiddleware
from fastapi.middleware.gzip import GZipMiddleware
from fastapi.responses import JSONResponse
from fastapi.staticfiles import StaticFiles
from slowapi import _rate_limit_exceeded_handler
from slowapi.errors import RateLimitExceeded

from app.api.router import api_router
from app.core.config import get_settings
from app.core.log_redaction import install_log_redaction
from app.core.rate_limit import limiter
from app.core.security_headers import SecurityHeadersMiddleware
from app.services.errors import (
    ConflictError,
    FileTooLargeError,
    InvalidDataError,
    NotFoundError,
    ServiceError,
    StorageError,
    UnsupportedFileError,
)

logger = logging.getLogger(__name__)

_STATUS_FOR_ERROR: dict[type[ServiceError], int] = {
    NotFoundError: status.HTTP_404_NOT_FOUND,
    ConflictError: status.HTTP_409_CONFLICT,
    InvalidDataError: status.HTTP_422_UNPROCESSABLE_CONTENT,
    UnsupportedFileError: status.HTTP_415_UNSUPPORTED_MEDIA_TYPE,
    FileTooLargeError: status.HTTP_413_CONTENT_TOO_LARGE,
    StorageError: status.HTTP_502_BAD_GATEWAY,
}


async def _service_error_handler(_: Request, exc: Exception) -> JSONResponse:
    assert isinstance(exc, ServiceError)  # noqa: S101 - registered for ServiceError only
    code = _STATUS_FOR_ERROR.get(type(exc), status.HTTP_400_BAD_REQUEST)
    return JSONResponse({"detail": exc.detail}, status_code=code)


def create_app() -> FastAPI:
    settings = get_settings()
    is_prod = settings.environment == "production"
    install_log_redaction(settings)
    for warning in settings.production_warnings():
        logger.warning("Production config: %s", warning)

    app = FastAPI(
        title=settings.app_name,
        version=settings.app_version,
        # Keep interactive docs off in production.
        docs_url=None if is_prod else "/docs",
        redoc_url=None,
        openapi_url=None if is_prod else "/openapi.json",
    )

    app.state.limiter = limiter
    app.add_exception_handler(RateLimitExceeded, _rate_limit_exceeded_handler)  # type: ignore[arg-type]
    app.add_exception_handler(ServiceError, _service_error_handler)

    # Middleware runs outermost-last: CORS sees the request first, gzip compresses last.
    app.add_middleware(GZipMiddleware, minimum_size=500)
    app.add_middleware(SecurityHeadersMiddleware, media_path=settings.media_path, hsts=is_prod)
    app.add_middleware(
        CORSMiddleware,
        allow_origins=settings.frontend_origin_list,
        allow_credentials=True,  # needed for the refresh-token cookie
        allow_methods=["GET", "POST", "PUT", "PATCH", "DELETE"],
        allow_headers=["Authorization", "Content-Type"],
    )

    app.include_router(api_router, prefix=settings.api_prefix)

    if not settings.use_cloudinary:
        # Dev / offline: serve locally stored uploads. Only admin-uploaded, type-checked files.
        settings.upload_dir.mkdir(parents=True, exist_ok=True)
        app.mount(settings.media_path, StaticFiles(directory=settings.upload_dir), name="media")
    return app


app = create_app()
