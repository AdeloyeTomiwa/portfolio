"""Owner login (PRD FR-8): short-lived access JWT + refresh JWT in an httpOnly cookie."""

from typing import Annotated

from fastapi import APIRouter, Cookie, Depends, Request, Response, status

from app.api.deps import DbSession, no_store, unauthorized
from app.core.config import get_settings
from app.core.rate_limit import limiter
from app.models import AdminUser
from app.schemas.auth import LoginRequest, TokenResponse
from app.services import auth as auth_service

router = APIRouter(prefix="/auth", tags=["auth"], dependencies=[Depends(no_store)])

RefreshCookie = Annotated[
    str | None, Cookie(alias=get_settings().refresh_cookie_name, include_in_schema=False)
]
UNAUTHORIZED = {status.HTTP_401_UNAUTHORIZED: {"description": "Invalid credentials or token"}}


def _token_response(response: Response, admin: AdminUser) -> TokenResponse:
    settings = get_settings()
    access, refresh = auth_service.issue_tokens(admin)
    response.set_cookie(
        key=settings.refresh_cookie_name,
        value=refresh,
        max_age=settings.refresh_token_days * 24 * 60 * 60,
        path=settings.auth_cookie_path,
        httponly=True,
        secure=True,
        samesite="strict",
    )
    return TokenResponse(access_token=access, expires_in=settings.access_token_minutes * 60)


def _clear_cookie(response: Response) -> None:
    settings = get_settings()
    response.delete_cookie(
        key=settings.refresh_cookie_name,
        path=settings.auth_cookie_path,
        httponly=True,
        secure=True,
        samesite="strict",
    )


@router.post("/login", response_model=TokenResponse, responses=UNAUTHORIZED)
@limiter.limit(lambda: get_settings().login_rate_limit)
def login(
    request: Request,  # required by slowapi to read the client IP
    response: Response,
    credentials: LoginRequest,
    db: DbSession,
) -> TokenResponse:
    """5 attempts per minute per IP. Same error for unknown email and wrong password."""
    admin = auth_service.authenticate(db, credentials.email, credentials.password)
    if admin is None:
        raise unauthorized("Incorrect email or password")
    return _token_response(response, admin)


@router.post("/refresh", response_model=TokenResponse, responses=UNAUTHORIZED)
def refresh(
    response: Response, db: DbSession, refresh_token: RefreshCookie = None
) -> TokenResponse:
    """Swap the refresh cookie for a new access token (and a fresh refresh cookie)."""
    admin = auth_service.admin_from_token(db, refresh_token, "refresh") if refresh_token else None
    if admin is None:
        raise unauthorized("Invalid or expired refresh token")
    return _token_response(response, admin)


@router.post("/logout", status_code=status.HTTP_204_NO_CONTENT)
def logout(response: Response, db: DbSession, refresh_token: RefreshCookie = None) -> None:
    """Revoke every token for this admin and clear the cookie. Always succeeds."""
    if refresh_token:
        admin = auth_service.admin_from_token(db, refresh_token, "refresh")
        if admin is not None:
            auth_service.revoke_tokens(db, admin)
    _clear_cookie(response)
