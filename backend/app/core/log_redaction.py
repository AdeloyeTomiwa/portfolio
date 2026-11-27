"""Scrub secrets from every log record, whichever logger (app, uvicorn, SQLAlchemy) emits it.

A safety net: no code is meant to log secrets, but an exception message (e.g. a database URL
with its password) or a future debug line could. Installed once from create_app().
"""

import logging
import re
from collections.abc import Callable, Iterable

from pydantic import SecretStr

from app.core.config import Settings

REDACTED = "[REDACTED]"

_PATTERNS: list[tuple[re.Pattern[str], str]] = [
    # Authorization: Bearer <token>
    (re.compile(r"(?i)(bearer\s+)[A-Za-z0-9._~+/=-]+"), rf"\1{REDACTED}"),
    # JWTs anywhere (header.payload.signature, base64url)
    (re.compile(r"eyJ[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}\.[A-Za-z0-9_-]{8,}"), REDACTED),
    # Credentials inside URLs: scheme://user:password@host
    (re.compile(r"(\b[a-z][a-z0-9+.-]*://[^:/\s@]+:)[^@\s/]+@"), rf"\1{REDACTED}@"),
    # key=value / "key": "value" for sensitive names
    (
        re.compile(
            r'(?i)("?(?:password|secret|api_key|token|refresh_token)"?\s*[:=]\s*"?)[^"\s,&}]+'
        ),
        rf"\1{REDACTED}",
    ),
]


def _secret_values(settings: Settings) -> list[str]:
    values = []
    for name in ("jwt_secret", "resend_api_key", "turnstile_secret", "cloudinary_url",
                 "admin_password", "ip_hash_secret"):  # fmt: skip
        value = getattr(settings, name, None)
        if isinstance(value, SecretStr) and len(value.get_secret_value()) >= 6:
            values.append(value.get_secret_value())
    return values


def redact(text: str, secrets: Iterable[str] = ()) -> str:
    for secret in secrets:
        text = text.replace(secret, REDACTED)
    for pattern, replacement in _PATTERNS:
        text = pattern.sub(replacement, text)
    return text


_installed = False


def install_log_redaction(settings: Settings) -> None:
    """Wrap the global LogRecord factory so every record's message is redacted."""
    global _installed
    if _installed:
        return
    secrets = _secret_values(settings)
    previous: Callable[..., logging.LogRecord] = logging.getLogRecordFactory()

    def factory(*args: object, **kwargs: object) -> logging.LogRecord:
        record = previous(*args, **kwargs)
        try:
            message = record.getMessage()
        except Exception:
            return record
        cleaned = redact(message, secrets)
        if cleaned != message:
            record.msg, record.args = cleaned, ()
        return record

    logging.setLogRecordFactory(factory)
    _installed = True
