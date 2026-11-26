from typing import Annotated

from fastapi import Depends, HTTPException, Response, status
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from sqlalchemy.orm import Session

from app.core.database import get_db
from app.models import AdminUser
from app.services import auth as auth_service

DbSession = Annotated[Session, Depends(get_db)]

PUBLIC_CACHE_CONTROL = "public, max-age=300"


def public_cache(response: Response) -> None:
    """Let browsers and CDNs cache public content for 5 minutes.

    Error responses (e.g. 404) are built separately and do not get this header.
    """
    response.headers["Cache-Control"] = PUBLIC_CACHE_CONTROL


def no_store(response: Response) -> None:
    """Admin and auth responses must never be cached anywhere."""
    response.headers["Cache-Control"] = "no-store"


_bearer = HTTPBearer(auto_error=False, description="Access token from POST /auth/login")


def unauthorized(detail: str = "Not authenticated") -> HTTPException:
    return HTTPException(
        status.HTTP_401_UNAUTHORIZED, detail, headers={"WWW-Authenticate": "Bearer"}
    )


def get_current_admin(
    db: DbSession,
    credentials: Annotated[HTTPAuthorizationCredentials | None, Depends(_bearer)],
) -> AdminUser:
    if credentials is None:
        raise unauthorized()
    admin = auth_service.admin_from_token(db, credentials.credentials, "access")
    if admin is None:
        raise unauthorized("Invalid or expired token")
    return admin


CurrentAdmin = Annotated[AdminUser, Depends(get_current_admin)]
