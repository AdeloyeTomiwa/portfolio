from enum import StrEnum
from typing import Annotated

from pydantic import AfterValidator, BaseModel, EmailStr, Field, StringConstraints

from app.models.contact import MessageStatus
from app.schemas.common import ReadMeta

MESSAGE_MAX_LENGTH = 5000  # PRD: 5,000-character limit with live counter


class ContactTopic(StrEnum):
    FULL_TIME_ROLE = "Full-time role"
    FREELANCE_PROJECT = "Freelance project"
    COLLABORATION = "Collaboration"
    OTHER = "Other"


def _single_line(value: str) -> str:
    """No control characters (stops header/subject injection via the name field)."""
    if any(ord(ch) < 32 or ord(ch) == 127 for ch in value):
        raise ValueError("must be a single line of plain text")
    return value


Name = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=2, max_length=100),
    AfterValidator(_single_line),
]
CompanyOrWebsite = Annotated[
    str, StringConstraints(strip_whitespace=True, max_length=200), AfterValidator(_single_line)
]
MessageText = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=10, max_length=MESSAGE_MAX_LENGTH)
]


class ContactRequest(BaseModel):
    """Public contact form payload (POST /contact)."""

    name: Name
    email: EmailStr
    company_or_website: CompanyOrWebsite | None = None
    topic: ContactTopic
    message: MessageText
    # Honeypot: hidden from humans with CSS. Any value means a bot. Accepted (no 422) so
    # bots get no signal; the request is then silently dropped.
    website_url: Annotated[str, Field(max_length=2000)] | None = None
    # Cloudflare Turnstile widget token. Required only when TURNSTILE_SECRET is set.
    turnstile_token: Annotated[str, Field(max_length=4096)] | None = None

    @property
    def is_bot(self) -> bool:
        return bool(self.website_url and self.website_url.strip())


class ContactResponse(BaseModel):
    detail: str = "Thanks! Your message has been sent."


class ContactMessageBase(BaseModel):
    name: str
    email: EmailStr
    company: str | None = None
    topic: str | None = None
    message: str


class ContactMessageUpdate(BaseModel):
    """Admin inbox: mark read / archive."""

    status: MessageStatus


class ContactMessageRead(ReadMeta, ContactMessageBase):
    status: MessageStatus
