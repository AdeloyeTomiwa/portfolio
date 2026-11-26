from enum import StrEnum

from sqlalchemy import Enum, String, Text
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, IdMixin, TimestampMixin


class MessageStatus(StrEnum):
    NEW = "new"
    READ = "read"
    ARCHIVED = "archived"


class ContactMessage(IdMixin, TimestampMixin, Base):
    __tablename__ = "contact_messages"

    name: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(254))
    company: Mapped[str | None] = mapped_column(String(200))
    topic: Mapped[str | None] = mapped_column(String(80))
    message: Mapped[str] = mapped_column(Text)
    # SHA-256 of IP + secret; raw IPs are never stored (PRD privacy).
    ip_hash: Mapped[str | None] = mapped_column(String(64))
    status: Mapped[MessageStatus] = mapped_column(
        Enum(
            MessageStatus,
            native_enum=False,
            length=20,
            values_callable=lambda e: [m.value for m in e],
        ),
        default=MessageStatus.NEW,
        server_default=MessageStatus.NEW.value,
        index=True,
    )
