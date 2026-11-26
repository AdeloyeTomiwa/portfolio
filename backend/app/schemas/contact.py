from typing import Annotated

from pydantic import BaseModel, EmailStr, Field

from app.models.contact import MessageStatus
from app.schemas.common import ReadMeta

MESSAGE_MAX_LENGTH = 5000  # PRD: 5,000-character limit with live counter


class ContactMessageBase(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=120)]
    email: EmailStr
    company: Annotated[str, Field(max_length=200)] | None = None
    topic: Annotated[str, Field(max_length=80)] | None = None
    message: Annotated[str, Field(min_length=1, max_length=MESSAGE_MAX_LENGTH)]


class ContactMessageCreate(ContactMessageBase):
    """Public contact form payload. Spam checks (honeypot, Turnstile) are added in week 4."""


class ContactMessageUpdate(BaseModel):
    """Admin inbox: mark read / archive."""

    status: MessageStatus


class ContactMessageRead(ReadMeta, ContactMessageBase):
    status: MessageStatus
