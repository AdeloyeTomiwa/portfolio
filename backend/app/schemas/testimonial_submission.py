"""Public "Recommend my work" form payload (POST /testimonials)."""

from typing import Annotated, Literal

from pydantic import AfterValidator, BaseModel, EmailStr, Field, HttpUrl, StringConstraints

from app.schemas.contact import _single_line

QUOTE_MIN, QUOTE_MAX = 20, 1200


def _absolute_https(value: HttpUrl) -> str:
    """Profile links must be absolute http(s) URLs so visitors can open and verify them."""
    return str(value)


Line = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=1, max_length=160),
    AfterValidator(_single_line),
]
Name = Annotated[
    str,
    StringConstraints(strip_whitespace=True, min_length=2, max_length=120),
    AfterValidator(_single_line),
]
OptionalLine = Annotated[
    str,
    StringConstraints(strip_whitespace=True, max_length=160),
    AfterValidator(_single_line),
]
QuoteText = Annotated[
    str, StringConstraints(strip_whitespace=True, min_length=QUOTE_MIN, max_length=QUOTE_MAX)
]
ProfileUrl = Annotated[HttpUrl, Field(max_length=500), AfterValidator(_absolute_https)]


class TestimonialSubmission(BaseModel):
    """Saved hidden; the owner reviews it and makes it visible from the admin."""

    name: Name
    role: Line
    company: OptionalLine | None = None
    relationship: OptionalLine | None = None
    quote: QuoteText
    profile_url: ProfileUrl
    email: EmailStr  # private: lets the owner confirm it is really them; never shown publicly
    consent: Literal[True]  # agreed to name, title, photo (if added) and words being published
    # Honeypot and Turnstile, as on the contact form.
    website_url: Annotated[str, Field(max_length=2000)] | None = None
    turnstile_token: Annotated[str, Field(max_length=4096)] | None = None

    @property
    def is_bot(self) -> bool:
        return bool(self.website_url and self.website_url.strip())


class TestimonialSubmissionResponse(BaseModel):
    detail: str = "Thank you! Your recommendation will appear once it has been reviewed."
