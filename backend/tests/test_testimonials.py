"""Testimonials: public list (visible only, ordered) and admin CRUD (auth + validation)."""

from collections.abc import Iterator
from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.main import app
from app.models import Testimonial
from app.services.email import EmailError, EmailMessage, get_email_sender
from app.services.turnstile import TurnstileUnavailableError, get_turnstile_verifier

ADMIN = "/api/v1/admin/testimonials"
PUBLIC = "/api/v1/testimonials"

PAYLOAD = {
    "name": "Ada Example",
    "role": "Engineering Manager",
    "company": "Example Ltd",
    "relationship": "Managed me on the payments team",
    "quote": "Shipped the repayment flow ahead of schedule and mentored two juniors.",
    "photo_url": "https://res.cloudinary.com/demo/image/upload/ada.jpg",
    "profile_url": "https://www.linkedin.com/in/ada-example",
    "given_on": "2026-05-01",
}


def _add(db: Session, name: str, order: int, *, visible: bool = True) -> None:
    db.add(Testimonial(name=name, role="CTO", quote="Great work.", order=order, visible=visible))
    db.commit()


def test_public_list_is_empty_by_default(client: TestClient, db: Session) -> None:
    res = client.get(PUBLIC)
    assert res.status_code == 200
    assert res.json() == []
    assert res.headers["Cache-Control"] == "public, max-age=300"


def test_public_list_only_visible_in_order(client: TestClient, db: Session) -> None:
    _add(db, "Second", 2)
    _add(db, "First", 1)
    _add(db, "Hidden", 0, visible=False)
    names = [t["name"] for t in client.get(PUBLIC).json()]
    assert names == ["First", "Second"]


def test_admin_requires_auth(client: TestClient, db: Session) -> None:
    assert client.get(ADMIN).status_code == 401
    assert client.post(ADMIN, json=PAYLOAD).status_code == 401


def test_admin_create_update_delete(
    client: TestClient, db: Session, auth_headers: dict[str, str]
) -> None:
    created = client.post(ADMIN, json=PAYLOAD, headers=auth_headers)
    assert created.status_code == 201, created.text
    body = created.json()
    assert body["profile_url"] == PAYLOAD["profile_url"]
    assert body["given_on"] == "2026-05-01"
    assert [t["name"] for t in client.get(PUBLIC).json()] == ["Ada Example"]

    updated = client.put(
        f"{ADMIN}/{body['id']}",
        json={"visible": False, "role": "VP Engineering"},
        headers=auth_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["role"] == "VP Engineering"
    assert updated.json()["quote"] == PAYLOAD["quote"]
    assert client.get(PUBLIC).json() == []

    assert client.delete(f"{ADMIN}/{body['id']}", headers=auth_headers).status_code == 204
    assert client.get(f"{ADMIN}/{body['id']}", headers=auth_headers).status_code == 404


def test_admin_rejects_bad_data(
    client: TestClient, db: Session, auth_headers: dict[str, str]
) -> None:
    for bad in (
        {**PAYLOAD, "quote": ""},
        {**PAYLOAD, "quote": "x" * 1201},
        {**PAYLOAD, "profile_url": "javascript:alert(1)"},
        {**PAYLOAD, "photo_url": "not a url"},
        {k: v for k, v in PAYLOAD.items() if k != "name"},
    ):
        assert client.post(ADMIN, json=bad, headers=auth_headers).status_code == 422, bad


# --- Public "Recommend my work" form -------------------------------------------------------

OWNER = "owner@example.com"
SUBMIT: dict[str, Any] = {
    "name": "Ada Example",
    "role": "Engineering Manager",
    "company": "Example Ltd",
    "relationship": "Managed me on the payments team",
    "quote": "Shipped the repayment flow ahead of schedule and mentored two juniors.",
    "profile_url": "https://www.linkedin.com/in/ada-example",
    "email": "ada@example.com",
    "consent": True,
}


class FakeSender:
    def __init__(self, fail: bool = False) -> None:
        self.sent: list[EmailMessage] = []
        self.fail = fail

    def send(self, message: EmailMessage) -> None:
        if self.fail:
            raise EmailError("provider down")
        self.sent.append(message)


class FakeTurnstile:
    def __init__(self, result: bool | Exception) -> None:
        self.result = result

    def verify(self, token: str | None, remote_ip: str | None) -> bool:
        if isinstance(self.result, Exception):
            raise self.result
        return self.result


@pytest.fixture
def sender(monkeypatch: pytest.MonkeyPatch) -> Iterator[FakeSender]:
    monkeypatch.setenv("CONTACT_TO_EMAIL", OWNER)
    get_settings.cache_clear()
    fake = FakeSender()
    app.dependency_overrides[get_email_sender] = lambda: fake
    yield fake
    app.dependency_overrides.pop(get_email_sender, None)
    get_settings.cache_clear()


def _rows(db: Session) -> list[Testimonial]:
    return list(db.scalars(select(Testimonial)))


def test_submission_is_saved_hidden_and_owner_is_alerted(
    client: TestClient, db: Session, sender: FakeSender
) -> None:
    res = client.post(PUBLIC, json=SUBMIT)
    assert res.status_code == 201, res.text
    assert res.headers["cache-control"] == "no-store"

    (row,) = _rows(db)
    assert row.visible is False
    assert row.submitted is True
    assert row.email == "ada@example.com"
    assert row.profile_url == SUBMIT["profile_url"]

    # Not public until approved, and the email is never exposed publicly.
    assert client.get(PUBLIC).json() == []
    row.visible = True
    db.commit()
    (public,) = client.get(PUBLIC).json()
    assert "email" not in public and "submitted" not in public

    (mail,) = sender.sent
    assert mail.to == OWNER
    assert mail.reply_to == "ada@example.com"
    assert "awaiting approval" in mail.subject
    assert SUBMIT["quote"] in mail.text


def test_admin_sees_private_fields(
    client: TestClient, db: Session, sender: FakeSender, auth_headers: dict[str, str]
) -> None:
    client.post(PUBLIC, json=SUBMIT)
    (row,) = client.get(ADMIN, headers=auth_headers).json()
    assert row["email"] == "ada@example.com"
    assert row["submitted"] is True
    assert row["visible"] is False


def test_new_submissions_go_to_the_end(client: TestClient, db: Session, sender: FakeSender) -> None:
    _add(db, "Existing", 4)
    client.post(PUBLIC, json=SUBMIT)
    submitted = db.scalars(select(Testimonial).where(Testimonial.submitted.is_(True))).one()
    assert submitted.order == 5


def test_honeypot_drops_silently(client: TestClient, db: Session, sender: FakeSender) -> None:
    res = client.post(PUBLIC, json={**SUBMIT, "website_url": "http://spam.example"})
    assert res.status_code == 201
    assert _rows(db) == []
    assert sender.sent == []


@pytest.mark.parametrize(
    "bad",
    [
        {"consent": False},
        {"consent": None},
        {"quote": "Too short"},
        {"quote": "x" * 1201},
        {"profile_url": "/relative/path"},
        {"profile_url": "javascript:alert(1)"},
        {"profile_url": None},
        {"email": "not-an-email"},
        {"name": "A"},
        {"name": "Ada\r\nBcc: x@example.com"},
        {"role": ""},
    ],
)
def test_submission_validation(
    client: TestClient, db: Session, sender: FakeSender, bad: dict[str, Any]
) -> None:
    assert client.post(PUBLIC, json={**SUBMIT, **bad}).status_code == 422
    assert _rows(db) == []


def test_email_failure_still_saves(client: TestClient, db: Session) -> None:
    failing = FakeSender(fail=True)
    app.dependency_overrides[get_email_sender] = lambda: failing
    try:
        assert client.post(PUBLIC, json=SUBMIT).status_code == 201
    finally:
        app.dependency_overrides.pop(get_email_sender, None)
    assert len(_rows(db)) == 1


def test_no_owner_email_configured_sends_nothing(
    client: TestClient, db: Session, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("CONTACT_TO_EMAIL", "")
    get_settings.cache_clear()
    fake = FakeSender()
    app.dependency_overrides[get_email_sender] = lambda: fake
    try:
        assert client.post(PUBLIC, json=SUBMIT).status_code == 201
    finally:
        app.dependency_overrides.pop(get_email_sender, None)
        get_settings.cache_clear()
    assert fake.sent == []


@pytest.mark.parametrize(
    ("verdict", "code"),
    [(False, 400), (TurnstileUnavailableError("down"), 503)],
)
def test_turnstile_rejections(
    client: TestClient,
    db: Session,
    sender: FakeSender,
    verdict: bool | Exception,
    code: int,
) -> None:
    app.dependency_overrides[get_turnstile_verifier] = lambda: FakeTurnstile(verdict)
    try:
        assert client.post(PUBLIC, json=SUBMIT).status_code == code
    finally:
        app.dependency_overrides.pop(get_turnstile_verifier, None)
    assert _rows(db) == []


def test_rate_limited(client: TestClient, db: Session, sender: FakeSender) -> None:
    codes = [client.post(PUBLIC, json=SUBMIT).status_code for _ in range(4)]
    assert codes == [201, 201, 201, 429]
