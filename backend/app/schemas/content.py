"""Read / Create / Update schemas for public portfolio content.

Create = full payload for POST, Update = every field optional for partial PUT/PATCH,
Read = what the API returns (includes id and timestamps).
"""

from datetime import date
from typing import Annotated, Self

from pydantic import BaseModel, EmailStr, Field, model_validator

from app.models.content import EducationKind
from app.schemas.common import OrderedFields, ReadMeta, ShortStr, UrlStr

Slug = Annotated[str, Field(min_length=1, max_length=120, pattern=r"^[a-z0-9]+(?:-[a-z0-9]+)*$")]
Tag = Annotated[str, Field(min_length=1, max_length=60)]


class _DateRange(BaseModel):
    @model_validator(mode="after")
    def _end_after_start(self) -> Self:
        start = getattr(self, "start_date", None)
        end = getattr(self, "end_date", None)
        if start and end and end < start:
            raise ValueError("end_date must be on or after start_date")
        return self


# --- Profile -----------------------------------------------------------------------------


class ProfileBase(BaseModel):
    name: ShortStr
    title: ShortStr
    headline: Annotated[str, Field(min_length=1, max_length=200)]
    about: Annotated[str, Field(min_length=1, max_length=2000)]
    location: ShortStr
    email: EmailStr
    github_url: UrlStr | None = None
    linkedin_url: UrlStr | None = None
    photo_url: UrlStr | None = None
    cv_url: UrlStr | None = None


class ProfileCreate(ProfileBase):
    pass


class ProfileUpdate(BaseModel):
    name: ShortStr | None = None
    title: ShortStr | None = None
    headline: Annotated[str, Field(min_length=1, max_length=200)] | None = None
    about: Annotated[str, Field(min_length=1, max_length=2000)] | None = None
    location: ShortStr | None = None
    email: EmailStr | None = None
    github_url: UrlStr | None = None
    linkedin_url: UrlStr | None = None
    photo_url: UrlStr | None = None
    cv_url: UrlStr | None = None


class ProfileRead(ReadMeta, ProfileBase):
    pass


class AdminProfileRead(ProfileRead):
    """Admin view of the profile, with the CV download counter (FR-6)."""

    cv_downloads: int


# --- Stat --------------------------------------------------------------------------------


class StatBase(OrderedFields):
    label: ShortStr
    value: Annotated[int, Field(ge=0)]
    suffix: Annotated[str, Field(max_length=10)] = ""


class StatCreate(StatBase):
    pass


class StatUpdate(BaseModel):
    label: ShortStr | None = None
    value: Annotated[int, Field(ge=0)] | None = None
    suffix: Annotated[str, Field(max_length=10)] | None = None
    order: int | None = None
    visible: bool | None = None


class StatRead(ReadMeta, StatBase):
    pass


# --- Project -----------------------------------------------------------------------------


class ProjectBase(OrderedFields, _DateRange):
    slug: Slug
    title: Annotated[str, Field(min_length=1, max_length=160)]
    summary: Annotated[str, Field(min_length=1, max_length=300)]
    body: str = ""
    role: Annotated[str, Field(max_length=160)] | None = None
    tech_stack: list[Tag] = []
    live_url: UrlStr | None = None
    repo_url: UrlStr | None = None
    images: list[UrlStr] = []
    metrics: list[Annotated[str, Field(min_length=1, max_length=200)]] = []
    featured: bool = False
    start_date: date | None = None
    end_date: date | None = None


class ProjectCreate(ProjectBase):
    pass


class ProjectUpdate(_DateRange):
    slug: Slug | None = None
    title: Annotated[str, Field(min_length=1, max_length=160)] | None = None
    summary: Annotated[str, Field(min_length=1, max_length=300)] | None = None
    body: str | None = None
    role: Annotated[str, Field(max_length=160)] | None = None
    tech_stack: list[Tag] | None = None
    live_url: UrlStr | None = None
    repo_url: UrlStr | None = None
    images: list[UrlStr] | None = None
    metrics: list[Annotated[str, Field(min_length=1, max_length=200)]] | None = None
    featured: bool | None = None
    start_date: date | None = None
    end_date: date | None = None
    order: int | None = None
    visible: bool | None = None


class ProjectRead(ReadMeta, ProjectBase):
    pass


class ProjectSummaryRead(ReadMeta, OrderedFields):
    """Project card for GET /projects: everything except the Markdown case-study body."""

    slug: str
    title: str
    summary: str
    role: str | None
    tech_stack: list[str]
    live_url: str | None
    repo_url: str | None
    images: list[str]
    metrics: list[str]
    featured: bool
    start_date: date | None
    end_date: date | None


# --- Experience --------------------------------------------------------------------------


class ExperienceBase(OrderedFields, _DateRange):
    company: Annotated[str, Field(min_length=1, max_length=160)]
    role: Annotated[str, Field(min_length=1, max_length=160)]
    start_date: date
    end_date: date | None = None
    bullets: list[Annotated[str, Field(min_length=1, max_length=400)]] = []
    is_tech: bool = True


class ExperienceCreate(ExperienceBase):
    pass


class ExperienceUpdate(_DateRange):
    company: Annotated[str, Field(min_length=1, max_length=160)] | None = None
    role: Annotated[str, Field(min_length=1, max_length=160)] | None = None
    start_date: date | None = None
    end_date: date | None = None
    bullets: list[Annotated[str, Field(min_length=1, max_length=400)]] | None = None
    is_tech: bool | None = None
    order: int | None = None
    visible: bool | None = None


class ExperienceRead(ReadMeta, ExperienceBase):
    pass


# --- Skill -------------------------------------------------------------------------------


class SkillBase(OrderedFields):
    name: Annotated[str, Field(min_length=1, max_length=80)]
    category: Annotated[str, Field(min_length=1, max_length=80)]
    icon_slug: Annotated[str, Field(max_length=80)] | None = None


class SkillCreate(SkillBase):
    pass


class SkillUpdate(BaseModel):
    name: Annotated[str, Field(min_length=1, max_length=80)] | None = None
    category: Annotated[str, Field(min_length=1, max_length=80)] | None = None
    icon_slug: Annotated[str, Field(max_length=80)] | None = None
    order: int | None = None
    visible: bool | None = None


class SkillRead(ReadMeta, SkillBase):
    pass


class SkillGroup(BaseModel):
    """GET /skills returns skills grouped by category."""

    category: str
    skills: list[SkillRead]


# --- Education ---------------------------------------------------------------------------


class EducationBase(OrderedFields, _DateRange):
    institution: Annotated[str, Field(min_length=1, max_length=200)]
    qualification: Annotated[str, Field(min_length=1, max_length=200)]
    kind: EducationKind
    start_date: date | None = None
    end_date: date | None = None


class EducationCreate(EducationBase):
    pass


class EducationUpdate(_DateRange):
    institution: Annotated[str, Field(min_length=1, max_length=200)] | None = None
    qualification: Annotated[str, Field(min_length=1, max_length=200)] | None = None
    kind: EducationKind | None = None
    start_date: date | None = None
    end_date: date | None = None
    order: int | None = None
    visible: bool | None = None


class EducationRead(ReadMeta, EducationBase):
    pass


# --- Testimonial -------------------------------------------------------------------------

Quote = Annotated[str, Field(min_length=1, max_length=1200)]
LongStr = Annotated[str, Field(min_length=1, max_length=160)]


class TestimonialBase(OrderedFields):
    name: ShortStr
    role: LongStr
    company: LongStr | None = None
    relationship: LongStr | None = None
    quote: Quote
    photo_url: UrlStr | None = None
    profile_url: UrlStr | None = None
    given_on: date | None = None


class TestimonialCreate(TestimonialBase):
    pass


class TestimonialUpdate(BaseModel):
    name: ShortStr | None = None
    role: LongStr | None = None
    company: LongStr | None = None
    relationship: LongStr | None = None
    quote: Quote | None = None
    photo_url: UrlStr | None = None
    profile_url: UrlStr | None = None
    given_on: date | None = None
    order: int | None = None
    visible: bool | None = None


class TestimonialRead(ReadMeta, TestimonialBase):
    pass


class AdminTestimonialRead(TestimonialRead):
    """Admin view: adds the private email and whether it came from the public form."""

    email: str | None = None
    submitted: bool = False
