"""Public contact form (PRD FR-3, FR-4, FR-5, FR-15)."""

import logging
from typing import Annotated

from fastapi import APIRouter, BackgroundTasks, Depends, HTTPException, Request, status

from app.api.deps import DbSession, no_store
from app.core.config import get_settings
from app.core.rate_limit import limiter
from app.schemas.contact import ContactRequest, ContactResponse
from app.services import contact as contact_service
from app.services.email import EmailSender, get_email_sender
from app.services.turnstile import (
    TurnstileUnavailableError,
    TurnstileVerifier,
    get_turnstile_verifier,
)

logger = logging.getLogger(__name__)
router = APIRouter(tags=["contact"], dependencies=[Depends(no_store)])


@router.post(
    "/contact",
    response_model=ContactResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_400_BAD_REQUEST: {"description": "Spam check (Turnstile) failed"},
        status.HTTP_429_TOO_MANY_REQUESTS: {"description": "More than 5 messages per hour"},
        status.HTTP_503_SERVICE_UNAVAILABLE: {"description": "Spam check unreachable"},
    },
)
@limiter.limit(lambda: get_settings().contact_rate_limit)
def submit_contact(
    request: Request,  # required by slowapi to read the client IP
    body: ContactRequest,
    background: BackgroundTasks,
    db: DbSession,
    sender: Annotated[EmailSender, Depends(get_email_sender)],
    turnstile: Annotated[TurnstileVerifier, Depends(get_turnstile_verifier)],
) -> ContactResponse:
    """Save the message, then email the owner and auto-reply after the response is sent.

    Email failures are logged and never change the 201: the message is already saved.
    """
    if body.is_bot:
        logger.info("Contact honeypot triggered; message dropped")
        return ContactResponse()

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

    message = contact_service.save_message(db, body, client_ip)
    background.add_task(contact_service.send_notifications, sender, message)
    return ContactResponse()
