import logging

import pytest
from fastapi.testclient import TestClient
from pydantic import SecretStr
from sqlalchemy.orm import Session

from app.core.config import Settings
from app.core.log_redaction import REDACTED, redact
from app.core.security_headers import API_CSP, MEDIA_CSP
from app.main import create_app
from app.models import AdminUser
from app.services.email import mask_email
from tests.conftest import ADMIN_EMAIL, ADMIN_PASSWORD

# --- Security headers ---------------------------------------------------------------------


@pytest.mark.parametrize("path", ["/api/v1/health", "/api/v1/stats", "/api/v1/nope"])
def test_api_responses_carry_security_headers(client: TestClient, db: Session, path: str) -> None:
    headers = client.get(path).headers
    assert headers["content-security-policy"] == API_CSP
    assert headers["x-content-type-options"] == "nosniff"
    assert headers["referrer-policy"] == "strict-origin-when-cross-origin"
    assert headers["x-frame-options"] == "DENY"
    assert "camera=()" in headers["permissions-policy"]
    assert "strict-transport-security" not in headers  # only in production


def test_error_and_rate_limited_responses_also_have_headers(
    client: TestClient, db: Session
) -> None:
    res = client.post("/api/v1/contact", json={})
    assert res.status_code == 422
    assert res.headers["x-content-type-options"] == "nosniff"


def test_media_gets_its_own_csp(client: TestClient, auth_headers: dict[str, str]) -> None:
    png = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
    url = client.post(
        "/api/v1/admin/uploads", files={"file": ("a.png", png, "image/png")}, headers=auth_headers
    ).json()["url"]
    headers = client.get(url).headers
    assert headers["content-security-policy"] == MEDIA_CSP
    assert headers["x-content-type-options"] == "nosniff"


def test_docs_csp_allows_swagger_assets(client: TestClient) -> None:
    csp = client.get("/docs").headers["content-security-policy"]
    assert "https://cdn.jsdelivr.net" in csp


def test_hsts_in_production(monkeypatch: pytest.MonkeyPatch, db: Session) -> None:
    monkeypatch.setattr(
        "app.main.get_settings",
        lambda: Settings(environment="production", jwt_secret=SecretStr("x" * 40), _env_file=None),
    )
    prod = TestClient(create_app(), base_url="https://testserver")
    res = prod.get("/api/v1/health")
    assert res.headers["strict-transport-security"].startswith("max-age=63072000")
    assert prod.get("/docs").status_code == 404  # interactive docs are off in production


# --- gzip ---------------------------------------------------------------------------------


def test_large_json_is_gzipped(client: TestClient, seeded: Session) -> None:
    res = client.get("/api/v1/experience", headers={"Accept-Encoding": "gzip"})
    assert res.headers["content-encoding"] == "gzip"
    assert res.json()  # TestClient transparently decompresses


def test_small_responses_are_not_gzipped(client: TestClient, db: Session) -> None:
    res = client.get("/api/v1/health", headers={"Accept-Encoding": "gzip"})
    assert "content-encoding" not in res.headers


# --- No secrets in logs -------------------------------------------------------------------


@pytest.mark.parametrize(
    ("text", "leak"),
    [
        ("Authorization: Bearer abc.def.ghi", "abc.def.ghi"),
        ("token eyJhbGciOiJIUzI1NiJ9.eyJzdWIiOiIxIn0.c2lnbmF0dXJlc2ln", "eyJhbGciOiJIUzI1NiJ9"),
        ("postgresql+psycopg://portfolio:hunter2pass@db:5432/x", "hunter2pass"),
        ('{"password": "correct horse"}', "correct horse"),
        ("cloudinary://key:s3cr3t@cloud", "s3cr3t"),
    ],
)
def test_redact_patterns(text: str, leak: str) -> None:
    cleaned = redact(text)
    assert leak not in cleaned
    assert REDACTED in cleaned


def test_redact_configured_secret_values() -> None:
    assert redact("key re_live_123456 used", ["re_live_123456"]) == f"key {REDACTED} used"


def test_log_records_are_redacted_globally(caplog: pytest.LogCaptureFixture) -> None:
    with caplog.at_level(logging.INFO):
        logging.getLogger("any.library").info("connecting to %s", "postgresql://u:topsecret@h/db")
    assert "topsecret" not in caplog.text
    assert REDACTED in caplog.text


def test_real_flows_log_no_secrets(
    client: TestClient, admin: AdminUser, caplog: pytest.LogCaptureFixture
) -> None:
    with caplog.at_level(logging.DEBUG):
        token = client.post(
            "/api/v1/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD}
        ).json()["access_token"]
        client.get("/api/v1/admin/stats", headers={"Authorization": f"Bearer {token}"})
        client.post(
            "/api/v1/contact",
            json={
                "name": "Ada Lovelace",
                "email": "ada@example.com",
                "topic": "Other",
                "message": "Hello there, testing logs.",
            },
        )
    for leak in (ADMIN_PASSWORD, token, "ada@example.com", "testclient"):
        assert leak not in caplog.text, f"{leak!r} was logged"


def test_mask_email() -> None:
    assert mask_email("ada.lovelace@example.com") == "a***@example.com"
    assert mask_email("not-an-email") == "***"
