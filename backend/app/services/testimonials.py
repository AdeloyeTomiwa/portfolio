"""Public testimonial submissions: save hidden for review, then alert the owner."""

import logging

from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.models import Testimonial
from app.schemas.testimonial_submission import TestimonialSubmission
from app.services.email import EmailError, EmailMessage, EmailSender

logger = logging.getLogger(__name__)


def save_submission(db: Session, data: TestimonialSubmission) -> Testimonial:
    """Store as hidden (visible=False) at the end of the list; the owner approves it."""
    last = db.scalar(select(func.max(Testimonial.order))) or 0
    row = Testimonial(
        name=data.name,
        role=data.role,
        company=data.company or None,
        relationship=data.relationship or None,
        quote=data.quote,
        profile_url=str(data.profile_url),
        email=str(data.email),
        submitted=True,
        visible=False,
        order=last + 1,
    )
    db.add(row)
    db.commit()
    db.refresh(row)
    return row


def owner_notification(row: Testimonial, to: str) -> EmailMessage:
    position = ", ".join(p for p in (row.role, row.company) if p)
    text = (
        f"{row.name} ({position}) sent a recommendation through your portfolio.\n\n"
        f"How we worked together: {row.relationship or 'not given'}\n"
        f"Profile: {row.profile_url}\n"
        f"Email: {row.email}\n\n"
        f"{row.quote}\n\n"
        "It is hidden until you approve it: Admin > Testimonials > switch it to visible."
    )
    return EmailMessage(
        to=to,
        subject=f"New testimonial from {row.name} (awaiting approval)",
        text=text,
        reply_to=row.email,
    )


def send_notification(sender: EmailSender, row: Testimonial) -> None:
    """Background task. Failures are logged; the submission is already saved."""
    owner = get_settings().contact_to_email
    if not owner:
        return
    try:
        sender.send(owner_notification(row, owner))
    except EmailError:
        logger.exception("Could not send testimonial alert #%s", row.id)
