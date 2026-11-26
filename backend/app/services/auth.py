from datetime import UTC, datetime

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.security import (
    InvalidTokenError,
    TokenType,
    create_token,
    decode_token,
    dummy_hash,
    hash_password,
    verify_password,
)
from app.models import AdminUser


def normalise_email(email: str) -> str:
    return email.strip().lower()


def get_admin_by_email(db: Session, email: str) -> AdminUser | None:
    return db.scalars(select(AdminUser).where(AdminUser.email == normalise_email(email))).first()


def authenticate(db: Session, email: str, password: str) -> AdminUser | None:
    """Return the admin if the credentials are right, else None. Records last_login."""
    admin = get_admin_by_email(db, email)
    if admin is None:
        verify_password(password, dummy_hash())  # same cost as a real check
        return None
    if not verify_password(password, admin.password_hash):
        return None
    admin.last_login = datetime.now(UTC)
    db.commit()
    return admin


def issue_tokens(admin: AdminUser) -> tuple[str, str]:
    """(access_token, refresh_token)"""
    return (
        create_token(admin.id, admin.token_version, "access"),
        create_token(admin.id, admin.token_version, "refresh"),
    )


def admin_from_token(db: Session, token: str, token_type: TokenType) -> AdminUser | None:
    """Resolve a JWT to its admin; None if invalid, expired or revoked."""
    try:
        user_id, version = decode_token(token, token_type)
    except InvalidTokenError:
        return None
    admin = db.get(AdminUser, user_id)
    if admin is None or admin.token_version != version:
        return None
    return admin


def revoke_tokens(db: Session, admin: AdminUser) -> None:
    """Invalidate every access and refresh token issued so far for this admin."""
    admin.token_version += 1
    db.commit()


class AdminExistsError(Exception):
    pass


def create_or_update_admin(db: Session, email: str, password: str) -> tuple[AdminUser, bool]:
    """Create the single owner account, or reset its password. Returns (admin, created).

    Refuses to create a second admin with a different email: the admin is owner-only.
    """
    email = normalise_email(email)
    existing = db.scalars(select(AdminUser)).all()
    match = next((a for a in existing if a.email == email), None)

    if match is None and existing:
        raise AdminExistsError(
            f"An admin already exists ({existing[0].email}). The admin panel is owner-only."
        )
    if match is None:
        admin = AdminUser(email=email, password_hash=hash_password(password))
        db.add(admin)
        db.commit()
        return admin, True

    match.password_hash = hash_password(password)
    match.token_version += 1  # a password reset logs out every session
    db.commit()
    return match, False
