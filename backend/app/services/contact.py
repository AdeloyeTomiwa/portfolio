"""Contact form: store the message, then notify the owner and auto-reply to the visitor."""

import hashlib
import hmac
import logging

from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import ContactMessage
from app.schemas.contact import ContactRequest
from app.services.email import EmailError, EmailMessage, EmailSender

logger = logging.getLogger(__name__)

AUTO_REPLY_SUBJECT = "Thanks for getting in touch"
# Deliberately contains no visitor-supplied text, so the form cannot be used to
# relay arbitrary content to third-party inboxes.
AUTO_REPLY_TEXT = """\
Hi,

Thanks for your message. I've received it and will get back to you as soon as I can.

Oluwatomiwa Adeloye
Full Stack Software Engineer, Lagos
"""


def hash_ip(ip: str | None) -> str | None:
    """Keyed SHA-256 (HMAC) of the IP. The raw IP is never stored."""
    if not ip:
        return None
    return hmac.new(get_settings().ip_hash_key, ip.encode(), hashlib.sha256).hexdigest()


def save_message(db: Session, data: ContactRequest, ip: str | None) -> ContactMessage:
    message = ContactMessage(
        name=data.name,
        email=str(data.email),
        company=data.company_or_website,
        topic=data.topic.value,
        message=data.message,
        ip_hash=hash_ip(ip),
    )
    db.add(message)
    db.commit()
    db.refresh(message)
    return message


def owner_notification(message: ContactMessage, to: str) -> EmailMessage:
    lines = [
        f"From: {message.name} <{message.email}>",
        f"Topic: {message.topic}",
    ]
    if message.company:
        lines.append(f"Company / website: {message.company}")
    lines += ["", message.message, "", f"Message #{message.id}. Reply to this email to answer."]
    return EmailMessage(
        to=to,
        subject=f"Portfolio contact: {message.topic} from {message.name}",
        text="\n".join(lines),
        reply_to=message.email,
    )


def auto_reply(message: ContactMessage, owner_email: str | None) -> EmailMessage:
    return EmailMessage(
        to=message.email, subject=AUTO_REPLY_SUBJECT, text=AUTO_REPLY_TEXT, reply_to=owner_email
    )


def send_notifications(sender: EmailSender, message: ContactMessage) -> None:
    """Run after the response is sent. Failures are logged, never raised: the message is saved."""
    owner = get_settings().contact_to_email
    if owner:
        _send_safely(sender, owner_notification(message, owner), f"owner alert #{message.id}")
    else:
        logger.warning("CONTACT_TO_EMAIL not set; no alert sent for message #%s", message.id)
    _send_safely(sender, auto_reply(message, owner), f"auto-reply #{message.id}")


def _send_safely(sender: EmailSender, email: EmailMessage, label: str) -> None:
    try:
        sender.send(email)
    except EmailError:
        logger.exception("Failed to send %s", label)
    except Exception:
        logger.exception("Unexpected error sending %s", label)
