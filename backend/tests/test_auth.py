from datetime import UTC, datetime, timedelta

import pytest
from fastapi.testclient import TestClient
from jose import jwt
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.core.security import create_token
from app.models import AdminUser
from tests.conftest import ADMIN_EMAIL, ADMIN_PASSWORD, login

AUTH = "/api/v1/auth"
ADMIN_PROBE = "/api/v1/admin/projects"


def test_login_returns_access_token_and_secure_refresh_cookie(
    client: TestClient, admin: AdminUser
) -> None:
    res = client.post(f"{AUTH}/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})

    assert res.status_code == 200
    body = res.json()
    assert body["token_type"] == "bearer"
    assert body["expires_in"] == 15 * 60
    assert "refresh_token" not in body

    cookie = res.headers["set-cookie"].lower()
    assert cookie.startswith("refresh_token=")
    for attr in ("httponly", "secure", "samesite=strict", "path=/api/v1/auth", "max-age=604800"):
        assert attr in cookie
    assert res.headers["cache-control"] == "no-store"


def test_access_token_lasts_15_minutes(client: TestClient, admin: AdminUser) -> None:
    token = login(client)["Authorization"].removeprefix("Bearer ")
    claims = jwt.get_unverified_claims(token)
    assert claims["exp"] - claims["iat"] == 15 * 60
    assert claims["type"] == "access"


def test_login_records_last_login(client: TestClient, admin: AdminUser, db: Session) -> None:
    assert admin.last_login is None
    login(client)
    db.refresh(admin)
    assert admin.last_login is not None


def test_email_is_case_insensitive(client: TestClient, admin: AdminUser) -> None:
    res = client.post(
        f"{AUTH}/login", json={"email": ADMIN_EMAIL.upper(), "password": ADMIN_PASSWORD}
    )
    assert res.status_code == 200


@pytest.mark.parametrize(
    ("email", "password"),
    [(ADMIN_EMAIL, "wrong password"), ("nobody@example.com", ADMIN_PASSWORD)],
)
def test_bad_credentials_get_the_same_401(
    client: TestClient, admin: AdminUser, email: str, password: str
) -> None:
    res = client.post(f"{AUTH}/login", json={"email": email, "password": password})
    assert res.status_code == 401
    assert res.json() == {"detail": "Incorrect email or password"}
    assert "set-cookie" not in res.headers


def test_login_rate_limit_triggers_on_sixth_attempt(client: TestClient, admin: AdminUser) -> None:
    bad = {"email": ADMIN_EMAIL, "password": "wrong password"}
    codes = [client.post(f"{AUTH}/login", json=bad).status_code for _ in range(6)]
    assert codes == [401] * 5 + [429]

    # Still blocked even with the right password until the window resets.
    good = {"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
    assert client.post(f"{AUTH}/login", json=good).status_code == 429


def test_refresh_issues_new_access_token(client: TestClient, admin: AdminUser) -> None:
    login(client)
    res = client.post(f"{AUTH}/refresh")
    assert res.status_code == 200
    new_headers = {"Authorization": f"Bearer {res.json()['access_token']}"}
    assert client.get(ADMIN_PROBE, headers=new_headers).status_code == 200
    assert "refresh_token=" in res.headers["set-cookie"]


def test_refresh_without_cookie_is_401(client: TestClient, admin: AdminUser) -> None:
    assert client.post(f"{AUTH}/refresh").status_code == 401


def test_refresh_rejects_an_access_token(client: TestClient, admin: AdminUser) -> None:
    access = login(client)["Authorization"].removeprefix("Bearer ")
    client.cookies.clear()
    res = client.post(f"{AUTH}/refresh", headers={"Cookie": f"refresh_token={access}"})
    assert res.status_code == 401


def test_logout_revokes_refresh_and_access_tokens(client: TestClient, admin: AdminUser) -> None:
    headers = login(client)
    assert client.get(ADMIN_PROBE, headers=headers).status_code == 200

    res = client.post(f"{AUTH}/logout")
    assert res.status_code == 204
    cleared = res.headers["set-cookie"].lower()
    assert cleared.startswith("refresh_token=")
    assert "max-age=0" in cleared

    assert client.get(ADMIN_PROBE, headers=headers).status_code == 401
    assert client.post(f"{AUTH}/refresh").status_code == 401


def test_logout_without_cookie_still_succeeds(client: TestClient) -> None:
    assert client.post(f"{AUTH}/logout").status_code == 204


# --- Unauthorised access ------------------------------------------------------------------

ADMIN_ROUTES = [
    ("GET", "/api/v1/admin/profile"),
    ("PUT", "/api/v1/admin/profile"),
    ("GET", "/api/v1/admin/stats"),
    ("POST", "/api/v1/admin/projects"),
    ("PUT", "/api/v1/admin/projects/1"),
    ("DELETE", "/api/v1/admin/projects/1"),
    ("PATCH", "/api/v1/admin/experience/reorder"),
    ("GET", "/api/v1/admin/skills"),
    ("DELETE", "/api/v1/admin/education/1"),
    ("GET", "/api/v1/admin/messages"),
    ("PATCH", "/api/v1/admin/messages/1"),
]


@pytest.mark.parametrize(("method", "path"), ADMIN_ROUTES)
def test_admin_routes_require_a_token(client: TestClient, method: str, path: str) -> None:
    res = client.request(method, path, json={})
    assert res.status_code == 401
    assert res.headers["www-authenticate"] == "Bearer"


def _token(secret: str | None = None, **overrides: object) -> str:
    """Hand-build an access JWT, optionally with bad claims or a different signing key."""
    now = datetime.now(UTC)
    claims = {"sub": "1", "type": "access", "ver": 0, "iat": now, "exp": now + timedelta(minutes=5)}
    claims.update(overrides)
    key = secret or get_settings().jwt_secret.get_secret_value()
    return jwt.encode(claims, key, algorithm="HS256")


def test_rejects_garbage_expired_forged_and_wrong_type_tokens(
    client: TestClient, admin: AdminUser
) -> None:
    now = datetime.now(UTC)
    tokens = {
        "garbage": "not-a-jwt",
        "expired": _token(sub=str(admin.id), exp=now - timedelta(seconds=1)),
        "forged": _token(sub=str(admin.id), secret="some-other-secret-value"),
        "refresh as access": create_token(admin.id, admin.token_version, "refresh"),
        "unknown user": _token(sub="999999"),
        "stale version": _token(sub=str(admin.id), ver=admin.token_version + 1),
    }
    for name, token in tokens.items():
        res = client.get(ADMIN_PROBE, headers={"Authorization": f"Bearer {token}"})
        assert res.status_code == 401, name
