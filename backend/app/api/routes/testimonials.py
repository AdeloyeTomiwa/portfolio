"""Public "Recommend my work" form: people submit their own testimonial for review."""

import logging
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status

from app.api.deps import DbSession, no_store
from app.core.config import get_settings
from app.core.rate_limit import limiter
from app.schemas.testimonial_submission import (
    TestimonialSubmission,
    TestimonialSubmissionResponse,
)
from app.services import testimonials as testimonial_service
from app.services.email import EmailSender, get_email_sender
from app.services.turnstile import (
    TurnstileUnavailableError,
    TurnstileVerifier,
    get_turnstile_verifier,
)

logger = logging.getLogger(__name__)
router = APIRouter(tags=["testimonials"], dependencies=[Depends(no_store)])


@router.post(
    "/testimonials",
    response_model=TestimonialSubmissionResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Spam check (Turnstile) failed"},
        status.HTTP_429_TOO_MANY_REQUESTS: {"description": "Too many submissions per hour"},
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Spam check unreachable"},
    },
)
@limiter.limit(lambda: get_settings().testimonial_rate_limit)
def submit_testimonial(
    request: Request,  # required by slowapi to read the client IP
    body: TestimonialSubmission,
    background: BackgroundTasks,
    db: DbSession,
    sender: Annotated[EmailSender, Depends(get_email_sender)],
    turnstile: Annotated[TurnstileVerifier, Depends(get_turnstile_verifier)],
) -> TestimonialSubmissionResponse:
    """Save hidden for the owner to review, then email the owner after the response."""
    if body.is_bot:
        logger.info("Testimonial honeypot triggered; submission dropped")
        return TestimonialSubmissionResponse()

    client_ip = request.client.host if request.client else None
    try:
        human = turnstile.verify(body.turnstile_token, client_ip)
    except TurnstileUnavailableError:
        logger.exception("Turnstile verification unavailable")
        raise HTTPException(
            status.HTTP_503_SERVICE_UNAVAILABLE, "Spam check is unavailable. Please try again."
        ) from None
    if not human:
        raise HTTPException(status.HTTP_400_BAD_REQUEST, "Spam check failed. Please try again.")

    row = testimonial_service.save_submission(db, body)
    background.add_task(testimonial_service.send_notification, sender, row)
    return TestimonialSubmissionResponse()
