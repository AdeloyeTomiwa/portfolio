"""Password hashing and JWT helpers. No database access here."""

import uuid
from datetime import UTC, datetime, timedelta
from functools import lru_cache
from typing import Literal

from jose import JWTError, jwt
from passlib.context import CryptContext

from app.core.config import get_settings

TokenType = Literal["access", "refresh"]


@lru_cache
def _pwd_context() -> CryptContext:
    return CryptContext(
        schemes=["bcrypt"], deprecated="auto", bcrypt__rounds=get_settings().bcrypt_rounds
    )


def hash_password(password: str) -> str:
    return _pwd_context().hash(password)


def verify_password(password: str, password_hash: str) -> bool:
    return _pwd_context().verify(password, password_hash)


# Hash of a random value, verified against when the email is unknown so that a login
# for a missing account takes as long as one with a wrong password (no user enumeration).
@lru_cache
def dummy_hash() -> str:
    return hash_password(uuid.uuid4().hex)


def create_token(user_id: int, token_version: int, token_type: TokenType) -> str:
    settings = get_settings()
    now = datetime.now(UTC)
    lifetime = (
        timedelta(minutes=settings.access_token_minutes)
        if token_type == "access"  # noqa: S105 - token kind, not a secret
        else timedelta(days=settings.refresh_token_days)
    )
    claims = {
        "sub": str(user_id),
        "type": token_type,
        "ver": token_version,
        "iat": now,
        "exp": now + lifetime,
        "jti": uuid.uuid4().hex,
    }
    return jwt.encode(
        claims, settings.jwt_secret.get_secret_value(), algorithm=settings.jwt_algorithm
    )


class InvalidTokenError(Exception):
    pass


def decode_token(token: str, expected_type: TokenType) -> tuple[int, int]:
    """Return (user_id, token_version) or raise InvalidTokenError."""
    settings = get_settings()
    try:
        claims = jwt.decode(
            token,
            settings.jwt_secret.get_secret_value(),
            algorithms=[settings.jwt_algorithm],
            options={"require_exp": True, "require_sub": True},
        )
    except JWTError as exc:
        raise InvalidTokenError(str(exc)) from exc

    if claims.get("type") != expected_type:
        raise InvalidTokenError("wrong token type")
    try:
        return int(claims["sub"]), int(claims["ver"])
    except (KeyError, TypeError, ValueError) as exc:
        raise InvalidTokenError("malformed claims") from exc
