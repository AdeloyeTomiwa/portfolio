import json
import logging
from collections.abc import Iterator
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.main import app
from app.models import ContactMessage, MessageStatus
from app.services.contact import AUTO_REPLY_TEXT, hash_ip
from app.services.email import (
    EmailError,
    EmailMessage,
    LogEmailSender,
    ResendEmailSender,
    get_email_sender,
)
from app.services.turnstile import (
    CloudflareTurnstile,
    SkipTurnstile,
    TurnstileUnavailableError,
    get_turnstile_verifier,
)

URL = "/api/v1/contact"
OWNER = "owner@example.com"

VALID: dict[str, Any] = {
    "name": "Ada Lovelace",
    "email": "ada@example.com",
    "company_or_website": "https://analytical.engine",
    "topic": "Freelance project",
    "message": "I need a FastAPI backend for my store.",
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
        self.calls: list[tuple[str | None, str | None]] = []

    def verify(self, token: str | None, remote_ip: str | None) -> bool:
        self.calls.append((token, remote_ip))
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


def _count(db: Session) -> int:
    return db.scalar(select(func.count()).select_from(ContactMessage)) or 0


# --- Success ------------------------------------------------------------------------------


def test_success_saves_message_and_sends_both_emails(
    client: TestClient, db: Session, sender: FakeSender
) -> None:
    res = client.post(URL, json=VALID)

    assert res.status_code == 201
    assert res.json() == {"detail": "Thanks! Your message has been sent."}
    assert res.headers["cache-control"] == "no-store"

    saved = db.scalars(select(ContactMessage)).one()
    assert saved.name == "Ada Lovelace"
    assert saved.company == "https://analytical.engine"
    assert saved.topic == "Freelance project"
    assert saved.status == MessageStatus.NEW

    owner_mail, auto_reply = sender.sent
    assert owner_mail.to == OWNER
    assert owner_mail.reply_to == "ada@example.com"
    assert "I need a FastAPI backend" in owner_mail.text
    assert auto_reply.to == "ada@example.com"
    assert auto_reply.text == AUTO_REPLY_TEXT  # no visitor text echoed back


def test_ip_is_stored_only_as_a_keyed_sha256(
    client: TestClient, db: Session, sender: FakeSender
) -> None:
    client.post(URL, json=VALID)
    saved = db.scalars(select(ContactMessage)).one()

    assert saved.ip_hash == hash_ip("testclient")  # TestClient's client host
    assert saved.ip_hash is not None
    assert len(saved.ip_hash) == 64
    assert "testclient" not in saved.ip_hash
    assert hash_ip("1.2.3.4") != hash_ip("1.2.3.5")
    assert hash_ip(None) is None


def test_optional_company_can_be_omitted(
    client: TestClient, db: Session, sender: FakeSender
) -> None:
    payload = {k: v for k, v in VALID.items() if k != "company_or_website"}
    assert client.post(URL, json=payload).status_code == 201
    assert db.scalars(select(ContactMessage)).one().company is None


def test_email_failure_still_saves_and_returns_201(
    client: TestClient, db: Session, sender: FakeSender, caplog: pytest.LogCaptureFixture
) -> None:
    sender.fail = True
    with caplog.at_level(logging.ERROR, logger="app.services.contact"):
        res = client.post(URL, json=VALID)

    assert res.status_code == 201
    assert _count(db) == 1
    assert "Failed to send owner alert" in caplog.text
    assert "Failed to send auto-reply" in caplog.text


def test_missing_contact_to_email_skips_owner_alert(
    client: TestClient, db: Session, sender: FakeSender, monkeypatch: pytest.MonkeyPatch
) -> None:
    monkeypatch.setenv("CONTACT_TO_EMAIL", "")
    get_settings.cache_clear()
    assert client.post(URL, json=VALID).status_code == 201
    assert [m.to for m in sender.sent] == ["ada@example.com"]


# --- Honeypot -----------------------------------------------------------------------------


def test_honeypot_filled_returns_201_but_saves_and_sends_nothing(
    client: TestClient, db: Session, sender: FakeSender
) -> None:
    res = client.post(URL, json={**VALID, "website_url": "http://spam.example"})

    assert res.status_code == 201
    assert res.json() == {"detail": "Thanks! Your message has been sent."}
    assert _count(db) == 0
    assert sender.sent == []


def test_blank_honeypot_is_treated_as_empty(
    client: TestClient, db: Session, sender: FakeSender
) -> None:
    assert client.post(URL, json={**VALID, "website_url": "  "}).status_code == 201
    assert _count(db) == 1


# --- Validation ---------------------------------------------------------------------------


@pytest.mark.parametrize(
    ("field", "value"),
    [
        ("name", "A"),
        ("name", "x" * 101),
        ("name", "Ada\r\nBcc: victim@example.com"),
        ("email", "not-an-email"),
        ("topic", "Spam"),
        ("message", "too short"),
        ("message", "x" * 5001),
        ("company_or_website", "x" * 201),
    ],
)
def test_invalid_fields_are_422(
    client: TestClient, db: Session, sender: FakeSender, field: str, value: str
) -> None:
    res = client.post(URL, json={**VALID, field: value})
    assert res.status_code == 422
    assert field in str(res.json()["detail"])
    assert _count(db) == 0


@pytest.mark.parametrize("missing", ["name", "email", "topic", "message"])
def test_required_fields_are_422(
    client: TestClient, db: Session, sender: FakeSender, missing: str
) -> None:
    payload = {k: v for k, v in VALID.items() if k != missing}
    assert client.post(URL, json=payload).status_code == 422


def test_whitespace_is_trimmed_before_length_checks(
    client: TestClient, db: Session, sender: FakeSender
) -> None:
    res = client.post(URL, json={**VALID, "message": "   short    "})
    assert res.status_code == 422


@pytest.mark.parametrize("topic", ["Full-time role", "Freelance project", "Collaboration", "Other"])
def test_every_topic_is_accepted(
    client: TestClient, db: Session, sender: FakeSender, topic: str
) -> None:
    assert client.post(URL, json={**VALID, "topic": topic}).status_code == 201


# --- Rate limit ---------------------------------------------------------------------------


def test_rate_limit_is_5_per_hour(client: TestClient, db: Session, sender: FakeSender) -> None:
    codes = [client.post(URL, json=VALID).status_code for _ in range(6)]
    assert codes == [201] * 5 + [429]
    assert _count(db) == 5


def test_rate_limit_also_counts_honeypot_hits(
    client: TestClient, db: Session, sender: FakeSender
) -> None:
    bot = {**VALID, "website_url": "x"}
    codes = [client.post(URL, json=bot).status_code for _ in range(6)]
    assert codes[-1] == 429


# --- Turnstile ----------------------------------------------------------------------------


@pytest.fixture
def turnstile() -> Iterator[FakeTurnstile]:
    fake = FakeTurnstile(result=True)
    app.dependency_overrides[get_turnstile_verifier] = lambda: fake
    yield fake
    app.dependency_overrides.pop(get_turnstile_verifier, None)


def test_turnstile_token_and_ip_are_passed_through(
    client: TestClient, db: Session, sender: FakeSender, turnstile: FakeTurnstile
) -> None:
    assert client.post(URL, json={**VALID, "turnstile_token": "tok"}).status_code == 201
    assert turnstile.calls == [("tok", "testclient")]


def test_turnstile_failure_is_400_and_not_saved(
    client: TestClient, db: Session, sender: FakeSender, turnstile: FakeTurnstile
) -> None:
    turnstile.result = False
    res = client.post(URL, json={**VALID, "turnstile_token": "bad"})
    assert res.status_code == 400
    assert _count(db) == 0
    assert sender.sent == []


def test_turnstile_outage_is_503(
    client: TestClient, db: Session, sender: FakeSender, turnstile: FakeTurnstile
) -> None:
    turnstile.result = TurnstileUnavailableError("timeout")
    assert client.post(URL, json={**VALID, "turnstile_token": "t"}).status_code == 503
    assert _count(db) == 0


def test_turnstile_is_skipped_without_secret() -> None:
    get_settings.cache_clear()
    assert isinstance(get_turnstile_verifier(), SkipTurnstile)


def test_turnstile_is_enforced_with_secret(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("TURNSTILE_SECRET", "0x-secret")
    get_settings.cache_clear()
    try:
        assert isinstance(get_turnstile_verifier(), CloudflareTurnstile)
    finally:
        get_settings.cache_clear()


def _turnstile_with(handler: Any) -> CloudflareTurnstile:
    return CloudflareTurnstile("secret", httpx.Client(transport=httpx.MockTransport(handler)))


def test_cloudflare_verifier_posts_secret_token_and_ip() -> None:
    seen: dict[str, str] = {}

    def handler(request: httpx.Request) -> httpx.Response:
        seen.update(dict(httpx.QueryParams(request.content.decode())))
        return httpx.Response(200, json={"success": True})

    assert _turnstile_with(handler).verify("tok", "1.2.3.4") is True
    assert seen == {"secret": "secret", "response": "tok", "remoteip": "1.2.3.4"}


def test_cloudflare_verifier_rejects_bad_or_missing_token() -> None:
    verifier = _turnstile_with(
        lambda _: httpx.Response(200, json={"success": False, "error-codes": ["invalid"]})
    )
    assert verifier.verify("bad", None) is False
    assert verifier.verify(None, None) is False


def test_cloudflare_verifier_raises_when_unreachable() -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        raise httpx.ConnectError("down", request=request)

    with pytest.raises(TurnstileUnavailableError):
        _turnstile_with(handler).verify("tok", None)


# --- Email senders ------------------------------------------------------------------------


def test_resend_sender_posts_expected_payload() -> None:
    captured: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        captured.append(request)
        return httpx.Response(200, json={"id": "abc"})

    client = httpx.Client(transport=httpx.MockTransport(handler))
    ResendEmailSender("re_key", "Me <me@example.com>", client).send(
        EmailMessage(to="ada@example.com", subject="Hi", text="Body", reply_to="me@example.com")
    )

    (req,) = captured
    assert str(req.url) == "https://api.resend.com/emails"
    assert req.headers["authorization"] == "Bearer re_key"
    assert json.loads(req.content) == {
        "from": "Me <me@example.com>",
        "to": ["ada@example.com"],
        "subject": "Hi",
        "text": "Body",
        "reply_to": "me@example.com",
    }


@pytest.mark.parametrize(
    "response",
    [httpx.Response(422, json={"message": "bad from"}), httpx.ConnectError("down")],
)
def test_resend_sender_raises_email_error(response: httpx.Response | Exception) -> None:
    def handler(request: httpx.Request) -> httpx.Response:
        if isinstance(response, Exception):
            raise response
        return response

    client = httpx.Client(transport=httpx.MockTransport(handler))
    with pytest.raises(EmailError):
        ResendEmailSender("k", "me@example.com", client).send(
            EmailMessage(to="a@example.com", subject="s", text="t")
        )


def test_sender_is_resend_only_when_key_set(monkeypatch: pytest.MonkeyPatch) -> None:
    get_settings.cache_clear()
    assert isinstance(get_email_sender(), LogEmailSender)
    monkeypatch.setenv("RESEND_API_KEY", "re_123")
    get_settings.cache_clear()
    try:
        assert isinstance(get_email_sender(), ResendEmailSender)
    finally:
        get_settings.cache_clear()


def test_log_sender_logs(caplog: pytest.LogCaptureFixture) -> None:
    with caplog.at_level(logging.INFO, logger="app.services.email"):
        LogEmailSender().send(EmailMessage(to="a@example.com", subject="Hello", text="t"))
    assert "Hello" in caplog.text
