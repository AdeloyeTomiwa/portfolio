from collections.abc import Sequence

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import ContactMessage, MessageStatus
from app.services.errors import NotFoundError


def list_messages(
    db: Session, status: MessageStatus | None, limit: int, offset: int
) -> Sequence[ContactMessage]:
    """Newest first. With no status filter, archived messages are left out."""
    stmt = select(ContactMessage)
    if status is None:
        stmt = stmt.where(ContactMessage.status != MessageStatus.ARCHIVED)
    else:
        stmt = stmt.where(ContactMessage.status == status)
    stmt = stmt.order_by(ContactMessage.created_at.desc(), ContactMessage.id.desc())
    return db.scalars(stmt.limit(limit).offset(offset)).all()


def set_status(db: Session, message_id: int, status: MessageStatus) -> ContactMessage:
    message = db.get(ContactMessage, message_id)
    if message is None:
        raise NotFoundError(f"Message {message_id} not found")
    message.status = status
    db.commit()
    db.refresh(message)
    return message
