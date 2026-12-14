"""SQLAlchemy models. Import every model here so Alembic autogenerate sees it."""

from app.models.admin import AdminUser
from app.models.base import Base
from app.models.contact import ContactMessage, MessageStatus
from app.models.content import (
    Education,
    EducationKind,
    Experience,
    Profile,
    Project,
    Skill,
    Stat,
    Testimonial,
)

__all__ = [
    "AdminUser",
    "Base",
    "ContactMessage",
    "Education",
    "EducationKind",
    "Experience",
    "MessageStatus",
    "Profile",
    "Project",
    "Skill",
    "Stat",
    "Testimonial",
]
