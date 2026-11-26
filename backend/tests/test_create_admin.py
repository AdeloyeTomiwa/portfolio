from collections.abc import Iterator

import pytest
from sqlalchemy import select
from sqlalchemy.orm import Session

from app import create_admin
from app.core.config import get_settings
from app.core.security import verify_password
from app.models import AdminUser


@pytest.fixture
def admin_env(monkeypatch: pytest.MonkeyPatch) -> Iterator[pytest.MonkeyPatch]:
    get_settings.cache_clear()
    yield monkeypatch
    get_settings.cache_clear()


def _run(env: pytest.MonkeyPatch, email: str | None, password: str | None) -> int:
    for key, value in (("ADMIN_EMAIL", email), ("ADMIN_PASSWORD", password)):
        # "" rather than unset, so a value in backend/.env cannot leak into the test.
        env.setenv(key, value or "")
    get_settings.cache_clear()
    return create_admin.main()


def test_creates_admin_with_bcrypt_hash(admin_env: pytest.MonkeyPatch, db: Session) -> None:
    assert _run(admin_env, "Owner@Example.com", "a very long passphrase") == 0

    admin = db.scalars(select(AdminUser)).one()
    assert admin.email == "owner@example.com"
    assert admin.password_hash.startswith("$2b$")
    assert verify_password("a very long passphrase", admin.password_hash)


def test_rerun_resets_password_and_revokes_tokens(
    admin_env: pytest.MonkeyPatch, db: Session
) -> None:
    _run(admin_env, "owner@example.com", "a very long passphrase")
    assert _run(admin_env, "owner@example.com", "another long passphrase") == 0

    admin = db.scalars(select(AdminUser)).one()
    db.refresh(admin)
    assert verify_password("another long passphrase", admin.password_hash)
    assert admin.token_version == 1


def test_refuses_a_second_owner(admin_env: pytest.MonkeyPatch, db: Session) -> None:
    _run(admin_env, "owner@example.com", "a very long passphrase")
    assert _run(admin_env, "intruder@example.com", "a very long passphrase") == 1
    assert len(db.scalars(select(AdminUser)).all()) == 1


@pytest.mark.parametrize(
    ("email", "password"),
    [
        (None, "a very long passphrase"),
        ("owner@example.com", None),
        ("not-an-email", "x" * 20),
        ("owner@example.com", "short"),
    ],
)
def test_rejects_missing_or_invalid_env(
    admin_env: pytest.MonkeyPatch, db: Session, email: str | None, password: str | None
) -> None:
    assert _run(admin_env, email, password) == 2
    assert db.scalars(select(AdminUser)).first() is None
