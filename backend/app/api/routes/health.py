import logging
from typing import Annotated

from fastapi import APIRouter, Depends, Response, status
from sqlalchemy import text
from sqlalchemy.exc import SQLAlchemyError
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.database import get_db
from app.schemas.health import HealthResponse, LiveResponse

logger = logging.getLogger(__name__)
router = APIRouter(tags=["health"])


# HEAD too: uptime monitors (e.g. UptimeRobot) often probe with HEAD.
@router.api_route("/health", methods=["GET", "HEAD"], response_model=HealthResponse)
def health(response: Response, db: Annotated[Session, Depends(get_db)]) -> HealthResponse:
    """Uptime check. Returns 503 if the database cannot be reached."""
    try:
        db.execute(text("SELECT 1"))
        db_status = "ok"
    except SQLAlchemyError:
        logger.exception("Health check: database unreachable")
        db_status = "error"

    response.headers["Cache-Control"] = "no-store"  # uptime checks must never see a cached answer
    if db_status != "ok":
        response.status_code = status.HTTP_503_SERVICE_UNAVAILABLE

    return HealthResponse(
        status="ok" if db_status == "ok" else "degraded",
        version=get_settings().app_version,
        commit=get_settings().git_commit[:12],
        database=db_status,
    )


@router.api_route("/health/live", methods=["GET", "HEAD"], response_model=LiveResponse)
def live(response: Response) -> LiveResponse:
    """Liveness only: the process answers. No database query, so frequent probes (Render's
    health check, a 5-minute uptime monitor) don't keep a scale-to-zero database awake."""
    response.headers["Cache-Control"] = "no-store"
    return LiveResponse(status="ok", commit=get_settings().git_commit[:12])
