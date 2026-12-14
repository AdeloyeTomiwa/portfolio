"""Public portfolio content, editable from the admin panel."""

from datetime import date
from enum import StrEnum

from sqlalchemy import Boolean, Date, Enum, Integer, String, Text, UniqueConstraint, false, true
from sqlalchemy.orm import Mapped, mapped_column

from app.models.base import Base, IdMixin, JSONList, OrderedMixin, TimestampMixin


class Profile(IdMixin, TimestampMixin, Base):
    """Single-row table holding the site owner's details."""

    __tablename__ = "profile"

    name: Mapped[str] = mapped_column(String(120))
    title: Mapped[str] = mapped_column(String(120))
    headline: Mapped[str] = mapped_column(String(200))
    about: Mapped[str] = mapped_column(Text)
    location: Mapped[str] = mapped_column(String(120))
    email: Mapped[str] = mapped_column(String(254))
    github_url: Mapped[str | None] = mapped_column(String(500))
    linkedin_url: Mapped[str | None] = mapped_column(String(500))
    photo_url: Mapped[str | None] = mapped_column(String(500))
    cv_url: Mapped[str | None] = mapped_column(String(500))
    # Incremented by GET /cv (PRD FR-6). Admin-only; not exposed publicly.
    cv_downloads: Mapped[int] = mapped_column(Integer, default=0, server_default="0")


class Stat(IdMixin, TimestampMixin, OrderedMixin, Base):
    __tablename__ = "stats"

    label: Mapped[str] = mapped_column(String(120), unique=True)
    value: Mapped[int] = mapped_column(Integer)
    suffix: Mapped[str] = mapped_column(String(10), default="", server_default="")


class Project(IdMixin, TimestampMixin, OrderedMixin, Base):
    __tablename__ = "projects"

    slug: Mapped[str] = mapped_column(String(120), unique=True, index=True)
    title: Mapped[str] = mapped_column(String(160))
    summary: Mapped[str] = mapped_column(String(300))
    body: Mapped[str] = mapped_column(Text, default="", server_default="")  # Markdown case study
    role: Mapped[str | None] = mapped_column(String(160))
    tech_stack: Mapped[list[str]] = mapped_column(JSONList, default=list)
    live_url: Mapped[str | None] = mapped_column(String(500))
    repo_url: Mapped[str | None] = mapped_column(String(500))
    images: Mapped[list[str]] = mapped_column(JSONList, default=list)
    metrics: Mapped[list[str]] = mapped_column(JSONList, default=list)
    featured: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
    start_date: Mapped[date | None] = mapped_column(Date)
    end_date: Mapped[date | None] = mapped_column(Date)  # None = ongoing


class Experience(IdMixin, TimestampMixin, OrderedMixin, Base):
    __tablename__ = "experience"
    __table_args__ = (UniqueConstraint("company", "role"),)

    company: Mapped[str] = mapped_column(String(160))
    role: Mapped[str] = mapped_column(String(160))
    start_date: Mapped[date] = mapped_column(Date)
    end_date: Mapped[date | None] = mapped_column(Date)  # None = present
    bullets: Mapped[list[str]] = mapped_column(JSONList, default=list)
    is_tech: Mapped[bool] = mapped_column(Boolean, default=True, server_default=true())


class Skill(IdMixin, TimestampMixin, OrderedMixin, Base):
    __tablename__ = "skills"
    __table_args__ = (UniqueConstraint("category", "name"),)

    name: Mapped[str] = mapped_column(String(80))
    category: Mapped[str] = mapped_column(String(80), index=True)
    icon_slug: Mapped[str | None] = mapped_column(String(80))  # simple-icons slug


class EducationKind(StrEnum):
    DEGREE = "degree"
    CERTIFICATE = "certificate"


class Education(IdMixin, TimestampMixin, OrderedMixin, Base):
    __tablename__ = "education"
    __table_args__ = (UniqueConstraint("institution", "qualification"),)

    institution: Mapped[str] = mapped_column(String(200))
    qualification: Mapped[str] = mapped_column(String(200))
    kind: Mapped[EducationKind] = mapped_column(
        Enum(
            EducationKind,
            native_enum=False,
            length=20,
            values_callable=lambda e: [m.value for m in e],
        )
    )
    start_date: Mapped[date | None] = mapped_column(Date)
    end_date: Mapped[date | None] = mapped_column(Date)


class Testimonial(IdMixin, TimestampMixin, OrderedMixin, Base):
    """A recommendation from a real colleague or client, with a link so visitors can verify them."""

    __tablename__ = "testimonials"

    name: Mapped[str] = mapped_column(String(120))
    role: Mapped[str] = mapped_column(String(160))  # e.g. "Engineering Manager"
    company: Mapped[str | None] = mapped_column(String(160))
    relationship: Mapped[str | None] = mapped_column(String(160))  # e.g. "Managed me at Crestbeam"
    quote: Mapped[str] = mapped_column(Text)
    photo_url: Mapped[str | None] = mapped_column(String(500))
    profile_url: Mapped[str | None] = mapped_column(String(500))  # LinkedIn or similar
    given_on: Mapped[date | None] = mapped_column(Date)
    # Set by the public "Recommend my work" form: never shown publicly, only in the admin.
    email: Mapped[str | None] = mapped_column(String(254))
    submitted: Mapped[bool] = mapped_column(Boolean, default=False, server_default=false())
