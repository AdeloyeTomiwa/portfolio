"""Read-side queries for public portfolio content. Only visible rows are ever returned."""

from collections.abc import Sequence
from itertools import groupby

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import Education, Experience, Profile, Project, Skill, Stat, Testimonial


def get_profile(db: Session) -> Profile | None:
    """The single profile row (lowest id if more than one exists)."""
    return db.scalars(select(Profile).order_by(Profile.id).limit(1)).first()


def list_stats(db: Session) -> Sequence[Stat]:
    stmt = select(Stat).where(Stat.visible.is_(True)).order_by(Stat.order, Stat.id)
    return db.scalars(stmt).all()


def list_projects(db: Session) -> Sequence[Project]:
    stmt = select(Project).where(Project.visible.is_(True)).order_by(Project.order, Project.id)
    return db.scalars(stmt).all()


def get_project_by_slug(db: Session, slug: str) -> Project | None:
    stmt = select(Project).where(Project.slug == slug, Project.visible.is_(True))
    return db.scalars(stmt).one_or_none()


def list_experience(db: Session) -> Sequence[Experience]:
    """Newest first: current roles (no end date) lead, then by start date descending.

    `order` only breaks ties between roles that started in the same month.
    """
    stmt = (
        select(Experience)
        .where(Experience.visible.is_(True))
        .order_by(
            Experience.end_date.is_(None).desc(),
            Experience.start_date.desc(),
            Experience.order,
            Experience.id,
        )
    )
    return db.scalars(stmt).all()


def list_skill_groups(db: Session) -> list[tuple[str, list[Skill]]]:
    """Visible skills grouped by category.

    Categories appear in the order of their first skill; skills keep their own `order`.
    """
    stmt = select(Skill).where(Skill.visible.is_(True)).order_by(Skill.order, Skill.id)
    skills = db.scalars(stmt).all()

    groups: dict[str, list[Skill]] = {}
    for category, items in groupby(skills, key=lambda s: s.category):
        groups.setdefault(category, []).extend(items)
    return list(groups.items())


def list_education(db: Session) -> Sequence[Education]:
    stmt = (
        select(Education).where(Education.visible.is_(True)).order_by(Education.order, Education.id)
    )
    return db.scalars(stmt).all()


def list_testimonials(db: Session) -> Sequence[Testimonial]:
    stmt = (
        select(Testimonial)
        .where(Testimonial.visible.is_(True))
        .order_by(Testimonial.order, Testimonial.id)
    )
    return db.scalars(stmt).all()
