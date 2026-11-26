"""Seed the database with real content from docs/CV.pdf.

Idempotent: every row is matched on a natural key (slug, label, company + role, ...).
By default existing rows are left alone, so edits made in the admin panel survive a re-run.
Pass --update to overwrite existing rows with the values below.

Run from backend/:  python -m app.seed           (or: make seed)
                    python -m app.seed --update
"""

import argparse
import logging
from collections.abc import Sequence
from dataclasses import dataclass, field
from datetime import date
from pathlib import Path
from typing import Any

from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import BACKEND_DIR, get_settings
from app.core.database import SessionLocal
from app.models import Education, EducationKind, Experience, Profile, Project, Skill, Stat
from app.models.base import Base
from app.services.errors import ServiceError
from app.services.storage import FileStorage, get_storage
from app.services.uploads import set_profile_cv, store_upload

logger = logging.getLogger("seed")

# docs/CV.pdf at the repo root (mounted at /docs in docker-compose).
DEFAULT_CV_PATH = BACKEND_DIR.parent / "docs" / "CV.pdf"

# Facts below come from the CV. Do not add numbers that are not in it.

PROFILE: dict[str, Any] = {
    "name": "Adeloye Oreoluwa Oluwatomiwa",
    "title": "Full Stack Software Engineer",
    "headline": "I build fast, secure web apps with Python and React.",
    "about": (
        "I'm a full stack engineer with a backend focus: I make web applications more scalable, "
        "faster and easier to build on, with clean APIs at the core. "
        "I led a project team to a 25% rise in user engagement, and my database optimisations "
        "cut response times by 30%. "
        "My ISO 27001 and ISO 9001 background gives me a security and quality edge: I helped "
        "implement security protocols that raised compliance by 50%."
    ),
    "location": "Lagos, Nigeria",
    "email": "adeloyeoluwatomiwa@gmail.com",
    "github_url": "https://github.com/AdeloyeTomiwa",
    "linkedin_url": "https://www.linkedin.com/in/oluwatomiwa-adeloye-a11404278/",
    # photo_url and cv_url are deliberately absent so --update never wipes uploads.
}

STATS: list[dict[str, Any]] = [
    {"label": "Increase in user engagement", "value": 25, "suffix": "%"},
    {"label": "Faster response times", "value": 30, "suffix": "%"},
    {"label": "Increase in security compliance", "value": 50, "suffix": "%"},
    {"label": "Projects shipped", "value": 4, "suffix": ""},
]

EK_HUB_BODY = """\
## Problem

EK-Hub Speakers needed an online store for its range of subwoofers, sound bars, bass speakers,
smart speakers and bookshelf speakers: somewhere customers could browse, check out and pay
securely.

## My role

Full Stack Web Developer at AtGlobal Marketing Limited. I architected and developed the platform
and stayed on to maintain it.

## Stack

Python and Flask on the backend.

## What I built

- A scalable, secure backend in Python and Flask.
- A seamless checkout flow with secure payment integration.
- User-friendly navigation across the product catalogue to improve conversion.
- Ongoing maintenance: regular updates, system improvements and security enhancements to
  support continued growth and performance.

## Results

- 25% increase in customer engagement within the first month.
"""

RESUGLOW_BODY = """\
## Problem

ResuGlow needed a set of feature enhancements designed and delivered by a small team, on a
fixed schedule and budget.

## My role

Team lead for a team of 5 developers. I managed project timelines and tasks and led the design
and implementation of the new features.

## Stack

<!-- TODO: add the ResuGlow stack (not listed on the CV). -->

## What I built

- Led the design and implementation of feature enhancements with a team of 5 developers.
- Planned and tracked timelines and tasks through delivery.

## Results

- 25% increase in user engagement.
- Delivered on schedule and under budget.
"""

HEALTHCARE_BODY = """\
## Problem

Build a fitness web application with a server-rendered Python backend and a relational
database.

## My role

Developer.

## Stack

Python (Flask), Jinja, MySQL, HTML, CSS and JavaScript.

## What I built

- A Flask application rendering pages with Jinja templates.
- A MySQL database behind the app.
- The frontend in HTML, CSS and JavaScript.

## Results

<!-- TODO: add results or a live link if available. -->
"""

PORTFOLIO_BODY = """\
## Problem

My CV was a PDF and my work lived across GitHub and LinkedIn. Nothing tied my backend
experience and measurable results together in one place a recruiter can browse in two minutes.

## My role

Sole developer: product spec, backend, frontend, deployment.

## Stack

React, TypeScript, Vite and Tailwind CSS on the frontend; Python, FastAPI, SQLAlchemy, Alembic
and PostgreSQL on the backend.

## What I built

- A FastAPI service that serves all site content over a versioned REST API.
- A React single-page site that loads every section from that API.
- An admin panel to edit projects, experience and skills without code changes.
- A contact form with spam protection and email alerts.

## Results

In progress.
"""

PROJECTS: list[dict[str, Any]] = [
    {
        "slug": "ek-hub-speakers",
        "title": "EK-Hub Speakers",
        "summary": (
            "E-commerce store for subwoofers, sound bars and smart speakers, with secure "
            "checkout and payments, built on Python and Flask."
        ),
        "body": EK_HUB_BODY,
        "role": "Full Stack Web Developer, AtGlobal Marketing Limited",
        "tech_stack": ["Python", "Flask"],
        "metrics": ["25% increase in customer engagement within the first month"],
        "featured": True,
        "start_date": date(2024, 9, 1),
        "end_date": date(2025, 7, 31),
    },
    {
        "slug": "resuglow",
        "title": "ResuGlow",
        "summary": (
            "Led a team of 5 developers shipping feature enhancements that lifted user "
            "engagement by 25%, on schedule and under budget."
        ),
        "body": RESUGLOW_BODY,
        "role": "Team lead (5 developers)",
        "tech_stack": [],
        "metrics": ["25% increase in user engagement", "Delivered on schedule and under budget"],
        "featured": True,
        "start_date": date(2024, 8, 1),
        "end_date": date(2024, 9, 30),
    },
    {
        "slug": "healthcare-and-co",
        "title": "Healthcare & Co",
        "summary": "Fitness web application built with Flask, Jinja and MySQL.",
        "body": HEALTHCARE_BODY,
        "role": "Developer",
        "tech_stack": ["Python", "Flask", "Jinja", "MySQL", "HTML", "CSS", "JavaScript"],
        "metrics": [],
        "featured": False,
        "start_date": date(2024, 2, 1),
        "end_date": date(2024, 5, 31),
    },
    {
        "slug": "portfolio",
        "title": "This portfolio",
        "summary": (
            "This site: a React + TypeScript frontend on a FastAPI and PostgreSQL backend, "
            "with an admin panel and a spam-protected contact form."
        ),
        "body": PORTFOLIO_BODY,
        "role": "Sole developer",
        "tech_stack": [
            "React",
            "TypeScript",
            "Tailwind CSS",
            "FastAPI",
            "SQLAlchemy",
            "PostgreSQL",
        ],
        "metrics": [],
        "featured": True,
        "start_date": date(2026, 11, 1),
        "end_date": None,
    },
]

# Newest first. Tech roles carry the detail; non-tech roles are kept short (PRD).
EXPERIENCE: list[dict[str, Any]] = [
    {
        "company": "Crestbeam Nigeria Limited",
        "role": "Mobile Developer",
        "start_date": date(2025, 8, 1),
        "end_date": None,
        "is_tech": True,
        "bullets": [
            "Deployed and managed multiple fintech mobile apps on the Google Play Store and Apple "
            "App Store with 100% store-policy compliance, giving 1,000+ users access to loan "
            "services.",
            "Coordinated offshore developers and third-party providers to deliver loan workflows, "
            "BVN login and Paystack integration, improving repayment success rates by 40%.",
            "Translated product requirements into development tasks, reducing implementation "
            "delays and achieving 90% on-time feature releases.",
            "Researched the digital lending market and drove the rollout of 2 new features that "
            "improved customer experience and app adoption.",
            "Resolved critical deployment and integration issues across mobile and web, reducing "
            "downtime by 35%.",
        ],
    },
    {
        "company": "AtGlobal Marketing Limited",
        "role": "Full Stack Web Developer & Business Development Officer",
        "start_date": date(2024, 9, 1),
        "end_date": date(2025, 7, 31),
        "is_tech": True,
        "bullets": [
            "Architected and developed a full-featured e-commerce platform for EK-Hub Speakers, "
            "driving a 25% increase in customer engagement within the first month.",
            "Built a scalable, secure Python and Flask backend with seamless checkout, secure "
            "payment integration and user-friendly navigation to improve conversion.",
            "Maintained the site with regular updates, system improvements and security "
            "enhancements.",
            "Developed sales strategies targeting untapped markets, increasing revenue.",
        ],
    },
    {
        "company": "Ultimate Innovations UK Limited",
        "role": "ISO Coordinator",
        "start_date": date(2023, 8, 1),
        "end_date": date(2024, 1, 31),
        "is_tech": False,
        "bullets": [
            "Created and maintained information security policies and procedures aligned with "
            "ISO 27001.",
            "Developed and implemented corrective action plans for non-compliance issues.",
            "Investigated premises and records to confirm compliance with licensing requirements.",
        ],
    },
    {
        "company": "Beaconade Network Limited",
        "role": "Beyond ICE 3 Installer",
        "start_date": date(2023, 4, 1),
        "end_date": date(2023, 7, 31),
        "is_tech": False,
        "bullets": [
            "Performed complex mechanical alignments and equipment calibration to quality "
            "standards.",
            "Diagnosed and troubleshot reported equipment issues.",
            "Mentored junior technicians in maintenance, repair and reporting.",
        ],
    },
    {
        "company": "YIN Consult",
        "role": "ISO Internal Auditor",
        "start_date": date(2022, 3, 1),
        "end_date": date(2023, 3, 31),
        "is_tech": False,
        "bullets": [
            "Planned and executed ISO engagements under the direction of management.",
            "Developed policies, procedures, controls, disaster recovery plans and technical "
            "documentation for applications, systems and infrastructure.",
            "Reported audit findings to management within defined timelines.",
        ],
    },
    {
        "company": "Folbim High School",
        "role": "Computer Science Teacher",
        "start_date": date(2021, 4, 1),
        "end_date": date(2021, 12, 31),
        "is_tech": True,
        "bullets": [
            "Planned and taught an up-to-date technology curriculum to 25 students.",
            "Ran a computer lab of 25 machines, troubleshooting hardware and software issues.",
            "Trained students in word-processing, spreadsheet and database programs.",
        ],
    },
]

# category -> [(name, simple-icons slug or None)], in display order (PRD grouping).
SKILLS: dict[str, list[tuple[str, str | None]]] = {
    "Languages": [("Python", "python"), ("JavaScript", "javascript")],
    "Frontend": [("React", "react"), ("HTML5", "html5"), ("CSS3", "css"), ("jQuery", "jquery")],
    "Backend": [("Flask", "flask"), ("FastAPI", "fastapi"), ("REST APIs", "openapiinitiative")],
    "Databases": [("MySQL", "mysql"), ("PostgreSQL", "postgresql"), ("SQLite", "sqlite")],
    "Tools and methods": [("Git", "git"), ("Agile Scrum", None), ("Kanban", None)],
    "Soft skills": [
        ("Leadership", None),
        ("Communication", None),
        ("Project management", None),
        ("Strategic planning", None),
    ],
}

EDUCATION: list[dict[str, Any]] = [
    {
        "institution": "Moat Academy for Developers",
        "qualification": "Graduate Certificate in Web Application Development",
        "kind": EducationKind.CERTIFICATE,
        "start_date": date(2024, 2, 1),
        "end_date": date(2024, 5, 31),
    },
    {
        "institution": "Ecole Supérieure des Technologies et de Gestion, Benin Republic",
        "qualification": "Bachelor in Computer System and Software",
        "kind": EducationKind.DEGREE,
        "start_date": date(2018, 9, 1),
        "end_date": date(2022, 1, 31),
    },
    {
        "institution": "YIN Consult",
        "qualification": "ISO 9001 QMS Implementation",
        "kind": EducationKind.CERTIFICATE,
        "start_date": None,
        "end_date": date(2023, 3, 31),
    },
    {
        "institution": "National Youth Service Corps",
        "qualification": "NYSC Discharge Certificate",
        "kind": EducationKind.CERTIFICATE,
        "start_date": None,
        "end_date": date(2023, 3, 31),
    },
]


@dataclass
class SeedResult:
    created: dict[str, int] = field(default_factory=dict)
    updated: dict[str, int] = field(default_factory=dict)

    def count(self, bucket: dict[str, int], table: str) -> None:
        bucket[table] = bucket.get(table, 0) + 1


def _upsert[M: Base](
    db: Session,
    model: type[M],
    keys: Sequence[str],
    values: dict[str, Any],
    *,
    update: bool,
    result: SeedResult,
) -> M:
    """Insert a row matched on `keys`; overwrite it only when `update` is True."""
    stmt = select(model).filter_by(**{k: values[k] for k in keys})
    row = db.scalars(stmt).one_or_none()
    table = model.__tablename__
    if row is None:
        row = model(**values)
        db.add(row)
        result.count(result.created, table)
    elif update:
        for name, value in values.items():
            setattr(row, name, value)
        result.count(result.updated, table)
    return row


def seed(db: Session, *, update: bool = False) -> SeedResult:
    result = SeedResult()

    # Profile is a single row: match the first one, whatever its name.
    profile = db.scalars(select(Profile).order_by(Profile.id)).first()
    if profile is None:
        db.add(Profile(**PROFILE))
        result.count(result.created, Profile.__tablename__)
    elif update:
        for name, value in PROFILE.items():
            setattr(profile, name, value)
        result.count(result.updated, Profile.__tablename__)

    for i, stat in enumerate(STATS):
        _upsert(db, Stat, ["label"], {**stat, "order": i}, update=update, result=result)

    for i, project in enumerate(PROJECTS):
        _upsert(db, Project, ["slug"], {**project, "order": i}, update=update, result=result)

    for i, job in enumerate(EXPERIENCE):
        values = {**job, "order": i}
        _upsert(db, Experience, ["company", "role"], values, update=update, result=result)

    order = 0
    for category, skills in SKILLS.items():
        for name, icon in skills:
            values = {"name": name, "category": category, "icon_slug": icon, "order": order}
            _upsert(db, Skill, ["category", "name"], values, update=update, result=result)
            order += 1

    for i, edu in enumerate(EDUCATION):
        values = {**edu, "order": i}
        _upsert(
            db, Education, ["institution", "qualification"], values, update=update, result=result
        )

    db.commit()
    return result


def seed_cv(db: Session, cv_path: Path, storage: FileStorage | None = None) -> str | None:
    """Upload the CV PDF and set it on the profile, only if no CV is set yet.

    Returns the new CV URL, or None when skipped.
    """
    profile = db.scalars(select(Profile).order_by(Profile.id)).first()
    if profile is None or profile.cv_url:
        return None
    if not cv_path.is_file():
        logger.warning("No CV at %s; skipping. Add it and re-run the seed.", cv_path)
        return None
    try:
        with cv_path.open("rb") as fh:
            stored = store_upload(
                storage or get_storage(), cv_path.name, fh, get_settings().max_upload_bytes
            )
        set_profile_cv(db, stored)
    except ServiceError as exc:
        logger.error("Could not upload CV from %s: %s", cv_path, exc.detail)
        return None
    return stored.url


def main(argv: Sequence[str] | None = None) -> None:
    parser = argparse.ArgumentParser(description="Seed the portfolio database from the CV.")
    parser.add_argument(
        "--update", action="store_true", help="overwrite existing rows with seed values"
    )
    parser.add_argument(
        "--cv", type=Path, default=DEFAULT_CV_PATH, help=f"CV PDF (default: {DEFAULT_CV_PATH})"
    )
    args = parser.parse_args(argv)

    logging.basicConfig(level=logging.INFO, format="%(message)s")
    with SessionLocal() as db:
        result = seed(db, update=args.update)
        cv_url = seed_cv(db, args.cv)
    if cv_url:
        logger.info("CV uploaded: %s", cv_url)

    created = ", ".join(f"{t}={n}" for t, n in result.created.items()) or "nothing"
    updated = ", ".join(f"{t}={n}" for t, n in result.updated.items()) or "nothing"
    logger.info("Seed complete. Created: %s. Updated: %s.", created, updated)


if __name__ == "__main__":
    main()
