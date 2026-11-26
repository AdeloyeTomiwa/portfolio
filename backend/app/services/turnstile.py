"""Server-side Cloudflare Turnstile verification (PRD FR-4)."""

import logging
from typing import Protocol

import httpx

from app.core.config import get_settings

logger = logging.getLogger(__name__)

SITEVERIFY_URL = "https://challenges.cloudflare.com/turnstile/v0/siteverify"


class TurnstileUnavailableError(Exception):
    """Cloudflare could not be reached; the request should be retried."""


class TurnstileVerifier(Protocol):
    def verify(self, token: str | None, remote_ip: str | None) -> bool: ...


class CloudflareTurnstile:
    def __init__(self, secret: str, client: httpx.Client | None = None) -> None:
        self._secret = secret
        self._client = client or httpx.Client(timeout=5.0)

    def verify(self, token: str | None, remote_ip: str | None) -> bool:
        if not token:
            return False
        data = {"secret": self._secret, "response": token}
        if remote_ip:
            data["remoteip"] = remote_ip
        try:
            res = self._client.post(SITEVERIFY_URL, data=data)
            res.raise_for_status()
            result = res.json()
        except (httpx.HTTPError, ValueError) as exc:
            raise TurnstileUnavailableError(str(exc)) from exc
        if not result.get("success"):
            logger.info("Turnstile rejected token: %s", result.get("error-codes"))
            return False
        return True


class SkipTurnstile:
    """Used when TURNSTILE_SECRET is not set (local dev). Accepts everything."""

    def verify(self, token: str | None, remote_ip: str | None) -> bool:
        return True


def get_turnstile_verifier() -> TurnstileVerifier:
    """FastAPI dependency. Tests override it."""
    secret = get_settings().turnstile_secret
    if secret is None or not secret.get_secret_value():
        return SkipTurnstile()
    return CloudflareTurnstile(secret.get_secret_value())
