"""Outgoing email behind a small interface, so routes and tests never talk to Resend directly."""

import logging
from dataclasses import dataclass
from typing import Protocol

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

RESEND_URL = "https://api.resend.com/emails"


@dataclass(frozen=True)
class EmailMessage:
    to: str
    subject: str
    text: str
    reply_to: str | None = None


class EmailError(Exception):
    """Raised when a message could not be handed to the email provider."""


class EmailSender(Protocol):
    def send(self, message: EmailMessage) -> None: ...


class ResendEmailSender:
    def __init__(self, api_key: str, from_address: str, client: httpx.Client | None = None) -> None:
        self._api_key = api_key
        self._from = from_address
        self._client = client or httpx.Client(timeout=10.0)

    def send(self, message: EmailMessage) -> None:
        payload: dict[str, object] = {
            "from": self._from,
            "to": [message.to],
            "subject": message.subject,
            "text": message.text,
        }
        if message.reply_to:
            payload["reply_to"] = message.reply_to
        try:
            res = self._client.post(
                RESEND_URL, json=payload, headers={"Authorization": f"Bearer {self._api_key}"}
            )
            res.raise_for_status()
        except httpx.HTTPStatusError as exc:
            raise EmailError(f"Resend returned {exc.response.status_code}") from exc
        except httpx.HTTPError as exc:
            raise EmailError(f"Could not reach Resend: {exc}") from exc


class LogEmailSender:
    """Local-dev fallback when RESEND_API_KEY is not set: logs instead of sending."""

    def send(self, message: EmailMessage) -> None:
        # The recipient is a visitor's personal data: log only a masked form (PRD privacy).
        logger.info(
            "Email (not sent, no RESEND_API_KEY) to=%s subject=%r",
            mask_email(message.to),
            message.subject,
        )


def mask_email(address: str) -> str:
    """ "ada.lovelace@example.com" -> "a***@example.com"."""
    user, _, domain = address.partition("@")
    return f"{user[:1]}***@{domain}" if domain else "***"


def get_email_sender() -> EmailSender:
    """FastAPI dependency. Tests override it with a fake."""
    settings = get_settings()
    key = settings.resend_api_key.get_secret_value() if settings.resend_api_key else ""
    if not key:
        return LogEmailSender()
    return ResendEmailSender(key, settings.email_from)
