"""Seed the database with real content from docs/CV.pdf.

Idempotent: every row is matched on a natural key (slug, label, company + role, ...).
By default existing rows are left alone, so edits made in the admin panel survive a re-run.
Pass --update to overwrite existing rows with the values below.
Pass --prune to hide (not delete) rows that are no longer in the seed, e.g. a project
dropped from the CV. Hidden rows stay editable in the admin panel.

Run from backend/:  python -m app.seed           (or: make seed)
                    python -m app.seed --update --prune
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
from app.models.base import Base, OrderedMixin
from app.services.errors import ServiceError
from app.services.storage import FileStorage, get_storage
from app.services.uploads import set_profile_cv, store_upload

logger = logging.getLogger("seed")

# docs/CV.pdf at the repo root (mounted at /docs in docker-compose).
DEFAULT_CV_PATH = BACKEND_DIR.parent / "docs" / "CV.pdf"

# Facts below come from the CV. Do not add numbers that are not in it.

PROFILE: dict[str, Any] = {
    "name": "Adeloye Oreoluwa Oluwatomiwa",
    "title": "Technical Lead & Full-Stack Software Engineer",
    "headline": "I lead and ship secure fintech software for lending, payments and invoicing.",
    "about": (
        "I'm a Technical Lead and full-stack engineer who builds and ships regulated fintech "
        "products: e-invoicing infrastructure, digital-lending mobile apps and e-commerce "
        "platforms. At Cryptware Systems I lead software engineering for the e-invoicing "
        "platform, owning the architecture, roadmap delivery, database design, code review "
        "standards and releases, and I mentor junior developers. "
        "I shipped the Hi Credit lending app (1M+ Google Play downloads), and my production work "
        "raised loan repayment success by 40% and cut downtime by 35%. "
        "My ISO 27001 and ISO 9001 background means the financial software I build is ready for "
        "security and audit checks."
    ),
    "location": "Lagos, Nigeria",
    "email": "adeloyeoluwatomiwa@gmail.com",
    "github_url": "https://github.com/AdeloyeTomiwa",
    "linkedin_url": "https://www.linkedin.com/in/oluwatomiwa-adeloye-a11404278/",
    # photo_url and cv_url are deliberately absent so --update never wipes uploads.
}

STATS: list[dict[str, Any]] = [
    {"label": "Hi Credit downloads on Google Play", "value": 1, "suffix": "M+"},
    {"label": "Higher loan repayment success", "value": 40, "suffix": "%"},
    {"label": "Less downtime", "value": 35, "suffix": "%"},
    {"label": "Feature releases on time", "value": 90, "suffix": "%"},
]

HI_CREDIT_BODY = """\
## Problem

Nigerian borrowers needed fast, collateral-free loans from their phones: N3,000 to N200,000 over
90 to 360 days, with identity checks and repayments that work for a regulated lender.

## My role

Mobile Developer at Crestbeam Nigeria Limited. I deployed and managed the app on Google Play and
coordinated offshore developers and third-party providers to deliver the core lending features.

## Stack

Android app with fintech integrations: BVN identity verification and Paystack payments.

## What I built

- Phone-number onboarding and BVN-based identity verification and login.
- Loan application, approval and repayment workflows.
- Paystack repayments.
- Google Play releases that met store policy for lending apps.

## Results

- 1M+ downloads, rated 4.3 from about 153K reviews.
- Loan repayment success rates up 40%.
- 90% of feature releases on time; downtime cut by 35%.
"""

VEER_BODY = """\
## Problem

Riders want fares they can trust and drivers want to keep what they earn. Veer is a ride-hailing
platform (pre-launch) built around both.

## My role

Product design, front-end and UX for the rider and driver web platform.

## Stack

Responsive, accessible web front end with spam-protected forms.

## What I built

- The rider flow: pickup and destination entry, ride-now or scheduled trips, vehicle options,
  and an upfront "Fair Price Promise" fare that stays fixed once the rider confirms.
- The driver side: a pass model where drivers keep 100% of fares, Normal, Silver and Gold tiers
  unlocked by completed trips, and a driver workspace with online/offline status, trip
  requests and earnings.
- Prototypes of safety and rewards features: verification, route-deviation alerts, SOS, trip
  sharing and referrals, with a privacy-first booking preview.

## Results

Pre-launch: the public site at veerride.com is taking early sign-ups.
"""

SL_GYM_BODY = """\
## Problem

A Nigerian fitness brand selling flexible memberships, group classes and personal training needed
one place for customers to buy plans and book sessions, and for staff to run the gym.

## My role

Full-stack developer.

## Stack

Python and Flask with MySQL/PostgreSQL, and a React front end. Hosted on PythonAnywhere.

## What I built

- Membership plan purchases with online payment.
- Class and session booking against live schedules.
- User accounts with a personal dashboard.
- An admin panel for members, plans, classes and schedules, so staff run day-to-day operations
  without a developer.

## Results

Staff manage members, plans and schedules themselves, without developer help.
"""

CRYPTWARE_BODY = """\
## Problem

Cryptware Systems is an NRS-licensed Systems Integrator and Access Point Provider for Nigeria's
e-invoicing regime. It needed an official website that explains its e-invoicing API and security
services to banks, government bodies and enterprises, shows credentials buyers can verify, and
turns visits into demo requests.

## My role

Technical Lead, Software Engineering at Cryptware Systems Limited. I lead engineering for the
company's e-invoicing platform and its web presence.

## Stack

React and Vite, with Zoho SalesIQ live chat.

## What I built

- Pages for the NRS-compliant e-invoicing offering, security services, blog, events and contact.
- A credentials section linking to the NRS Service Provider Directory and certificates, so
  claims can be checked independently.
- An interactive invoice preview and download links for the e-Invoicely mobile app.
- "Request Demo" and contact flows with live chat for sales enquiries.

## Results

Live at cryptwaresystems.com.
"""

GRF_DALLEY_BODY = """\
## Problem

G.R.F. Dalley & Partners, a Nigerian commercial law firm established in 1962, needed a modern
website that presents its practice areas, industries and people, and makes it easy for
businesses to start a conversation with the firm.

## My role

Design and front-end development.

## Stack

React and Vite, hosted on Render.

## What I built

- Home, About, Industry, Practice, People, Insights and Contact pages.
- Practice-area pages covering corporate and commercial, litigation, banking and finance,
  arbitration, technology and IP, and aviation.
- A consent banner that keeps optional analytics and embeds off until the visitor allows them.

## Results

Live at grfdalleyandpartners.onrender.com.
"""

GAINESVILLE_BODY = """\
## Problem

Gainesville Energy Services provides marine logistics, power and gas pipeline services to
Nigeria's oil and gas industry. It needed a credible website that explains its three service
lines, its safety record and how clients engage it, and that collects quote requests.

## My role

Design and front-end development.

## Stack

Astro, hosted on Netlify.

## What I built

- Service pages for marine logistics, power and gas pipelines.
- Industries, HSE and compliance, and "work with us" pages, with key company figures.
- A "Request a quote" flow and a five-step engagement overview.

## Results

Preview live at gainesville-energy-preview.netlify.app.
"""

HEALTHBRIDGE_BODY = """\
## Problem

HealthBridge Leicester CIC is a not-for-profit community health organisation in Leicester, UK.
It needed a website that explains its programmes to residents, especially underserved and
multilingual communities, and makes it easy to refer someone, get support or get involved.

## My role

Design and front-end development.

## Stack

React Router (framework mode), Vite and Tailwind CSS.

## What I built

- About, Programmes, Impact, Get Involved, Blog and Contact pages.
- Programme pages for Nurture Leicester (postnatal peer support), Women's Health Circle,
  Recovery Companion and the upcoming Health Hub Leicester.
- "Refer Someone" and "Get Support" calls to action, with accessible, skip-linked navigation.

## Results

Live at healthbridgeleicester.org.
"""

PROJECTS: list[dict[str, Any]] = [
    {
        "slug": "cryptware-systems",
        "title": "Cryptware Systems",
        "summary": (
            "Official website of an NRS-licensed e-invoicing integrator: e-invoicing API, "
            "security services, verifiable credentials and the e-Invoicely app."
        ),
        "body": CRYPTWARE_BODY,
        "role": "Technical Lead, Cryptware Systems Limited",
        "tech_stack": ["React", "Vite", "E-invoicing", "NRS compliance"],
        "live_url": "https://cryptwaresystems.com",
        "repo_url": None,
        "images": ["/work/cryptware.webp"],
        "metrics": [],
        "featured": True,
        "start_date": date(2026, 6, 1),
        "end_date": None,
    },
    {
        "slug": "hi-credit",
        "title": "Hi Credit",
        "summary": (
            "Digital lending app for Nigerian borrowers with BVN verification, loan workflows "
            "and Paystack repayments. 1M+ Google Play downloads, rated 4.3."
        ),
        "body": HI_CREDIT_BODY,
        "role": "Mobile Developer, Crestbeam Nigeria Limited",
        "tech_stack": ["Android", "Google Play", "BVN verification", "Paystack"],
        "live_url": "https://play.google.com/store/apps/details?id=com.may.android.hicredit",
        "repo_url": None,
        "images": ["/work/hi-credit.webp"],
        "metrics": [
            "1M+ downloads, rated 4.3 from about 153K reviews",
            "Loan repayment success up 40%",
        ],
        "featured": True,
        "start_date": date(2025, 8, 1),
        "end_date": date(2026, 5, 31),
    },
    {
        "slug": "veer",
        "title": "Veer",
        "summary": (
            "Ride-hailing platform (pre-launch) with fixed upfront fares for riders and a pass "
            "model where drivers keep 100% of fares."
        ),
        "body": VEER_BODY,
        "role": "Product design, front-end, UX",
        "tech_stack": ["HTML5", "CSS3", "JavaScript"],
        "live_url": "https://veerride.com",
        "repo_url": None,
        "images": ["/work/veer.webp"],
        "metrics": [],
        "featured": True,
        "start_date": None,
        "end_date": None,
    },
    {
        "slug": "sl-gym-fit",
        "title": "SL Gym/FIT",
        "summary": (
            "Gym membership and class booking platform with online payments, live schedules, "
            "member dashboards and a staff admin panel."
        ),
        "body": SL_GYM_BODY,
        "role": "Full-stack developer",
        "tech_stack": ["Python", "Flask", "React", "MySQL", "PostgreSQL"],
        "live_url": "https://speedlord.pythonanywhere.com",
        "repo_url": None,
        "images": ["/work/sl-gym.webp"],
        "metrics": [],
        "featured": True,
        "start_date": None,
        "end_date": None,
    },
    {
        "slug": "grf-dalley-and-partners",
        "title": "G.R.F. Dalley & Partners",
        "summary": (
            "Website for a Nigerian commercial law firm founded in 1962: practice areas, "
            "industries, people, insights and a consent-first cookie banner."
        ),
        "body": GRF_DALLEY_BODY,
        "role": "Design and front-end development",
        "tech_stack": ["React", "Vite", "Render"],
        "live_url": "https://grfdalleyandpartners.onrender.com",
        "repo_url": None,
        "images": ["/work/grf-dalley.webp"],
        "metrics": [],
        "featured": False,
        "start_date": None,
        "end_date": None,
    },
    {
        "slug": "gainesville-energy",
        "title": "Gainesville Energy Services",
        "summary": (
            "Website for an oil and gas services company: marine logistics, power and gas "
            "pipeline services, HSE and compliance, and quote requests."
        ),
        "body": GAINESVILLE_BODY,
        "role": "Design and front-end development",
        "tech_stack": ["Astro", "Netlify"],
        "live_url": "https://gainesville-energy-preview.netlify.app",
        "repo_url": None,
        "images": ["/work/gainesville.webp"],
        "metrics": [],
        "featured": False,
        "start_date": None,
        "end_date": None,
    },
    {
        "slug": "healthbridge-leicester",
        "title": "HealthBridge Leicester",
        "summary": (
            "Website for a Leicester community health CIC: postnatal, women's wellbeing and "
            "recovery programmes, referrals and ways to get involved."
        ),
        "body": HEALTHBRIDGE_BODY,
        "role": "Design and front-end development",
        "tech_stack": ["React Router", "Vite", "Tailwind CSS"],
        "live_url": "https://healthbridgeleicester.org",
        "repo_url": None,
        "images": ["/work/healthbridge.webp"],
        "metrics": [],
        "featured": False,
        "start_date": None,
        "end_date": None,
    },
]

# Newest first. Tech roles carry the detail; non-tech roles are kept short (PRD).
EXPERIENCE: list[dict[str, Any]] = [
    {
        "company": "Cryptware Systems Limited",
        "role": "Technical Lead, Software Engineering",
        "start_date": date(2026, 6, 1),
        "end_date": None,
        "is_tech": True,
        "bullets": [
            "Lead end-to-end product delivery for the company's NRS-licensed e-invoicing platform "
            "and full-stack applications, reporting to the Executive Director, IT and the CEO.",
            "Own the application architecture across front end and back end and set the "
            "technical direction for the product suite.",
            "Run e-invoicing feature delivery and roadmap execution, turning regulatory and "
            "client requirements into scheduled, shippable releases.",
            "Design and optimise database schemas and enforce application-layer security for "
            "financial and tax-sensitive data.",
            "Set the team's engineering standards and code review process, and mentor junior "
            "developers.",
            "Own product-side QA, debugging and release management, so every release is tested "
            "before it reaches clients.",
            "Design and build the platform's APIs, co-lead production incident triage and run "
            "security reviews on new features.",
            "Represent engineering in client technical meetings and guide cross-functional "
            "decisions on the hardware and software behind the products.",
        ],
    },
    {
        "company": "Crestbeam Nigeria Limited",
        "role": "Mobile Developer",
        "start_date": date(2025, 8, 1),
        "end_date": date(2026, 5, 31),
        "is_tech": True,
        "bullets": [
            "Deployed and managed several fintech lending apps on Google Play and the Apple App "
            "Store with full store-policy compliance, including Hi Credit (1M+ downloads, rated "
            "4.3 from about 153K reviews).",
            "Coordinated offshore developers and third-party providers to deliver loan "
            "workflows, BVN-based login and Paystack integration, raising repayment success "
            "rates by 40%.",
            "Turned product requirements into development tasks, cutting implementation delays "
            "and keeping 90% of feature releases on time.",
            "Researched competitors in Nigerian digital lending and drove the launch of 2 new "
            "features that improved customer experience and app adoption.",
            "Resolved critical deployment and integration issues across mobile and web, reducing "
            "downtime by 35%.",
        ],
    },
    {
        "company": "AtGlobal Marketing Limited",
        "role": "Full-Stack Web Developer",
        "start_date": date(2024, 9, 1),
        "end_date": date(2025, 7, 31),
        "is_tech": True,
        "bullets": [
            "Architected and built the EK-Hub online store (ekhubstore.com), increasing customer "
            "engagement by 25% in its first month.",
            "Built the first version on a custom Python/Flask back end with secure checkout and "
            "payment integration, then moved the store to WordPress/WooCommerce so the business "
            "team could manage products themselves.",
            "Developed sales strategies for new markets and managed client relationships, "
            "increasing revenue.",
        ],
    },
    {
        "company": "Ultimate Innovations UK Limited",
        "role": "ISO Coordinator",
        "start_date": date(2023, 8, 1),
        "end_date": date(2024, 1, 31),
        "is_tech": False,
        "bullets": [
            "Wrote ISO 27001-aligned security policies and ran compliance corrective actions.",
        ],
    },
    {
        "company": "Beaconade Network Limited",
        "role": "Beyond ICE 3 Installer",
        "start_date": date(2023, 4, 1),
        "end_date": date(2023, 7, 31),
        "is_tech": False,
        "bullets": [
            "Diagnosed equipment, wrote maintenance procedures and mentored technicians.",
        ],
    },
    {
        "company": "YIN Consult",
        "role": "ISO Internal Auditor",
        "start_date": date(2022, 3, 1),
        "end_date": date(2023, 3, 31),
        "is_tech": False,
        "bullets": [
            "Ran ISO audits and wrote disaster recovery plans and technical documentation.",
        ],
    },
    {
        "company": "Folbim High School",
        "role": "Computer Science Teacher",
        "start_date": date(2021, 4, 1),
        "end_date": date(2021, 12, 31),
        "is_tech": True,
        "bullets": [
            "Taught 25 students and managed the computer lab.",
        ],
    },
]

# category -> [(name, simple-icons slug or None)], in display order (PRD grouping).
SKILLS: dict[str, list[tuple[str, str | None]]] = {
    "Languages": [("Python", "python"), ("JavaScript", "javascript")],
    "Frontend": [
        ("React", "react"),
        ("HTML5", "html5"),
        ("CSS3", "css"),
        ("jQuery", "jquery"),
        ("Jinja", "jinja"),
    ],
    "Backend": [("Flask", "flask"), ("FastAPI", "fastapi"), ("REST APIs", "openapiinitiative")],
    "Databases": [("PostgreSQL", "postgresql"), ("MySQL", "mysql"), ("SQLite", "sqlite")],
    "CMS and e-commerce": [
        ("WordPress", "wordpress"),
        ("WooCommerce", "woocommerce"),
        ("Elementor", "elementor"),
    ],
    "Mobile and fintech": [
        ("Google Play", "googleplay"),
        ("Apple App Store", "appstore"),
        ("Paystack", None),
        ("BVN authentication", None),
        ("E-invoicing", None),
    ],
    "Technical leadership": [
        ("Architecture", None),
        ("Code review", None),
        ("Mentoring", None),
        ("Release management", None),
        ("Incident triage", None),
    ],
    "Tools and methods": [("Git", "git"), ("Agile Scrum", None), ("Kanban", None)],
    "Security and compliance": [
        ("ISO 27001", None),
        ("ISO 9001 QMS", None),
        ("NDPR-aware data handling", None),
    ],
}

EDUCATION: list[dict[str, Any]] = [
    {
        "institution": "Moat Academy for Developers",
        "qualification": "Graduate Certificate in Web Application Development (Distinction)",
        "kind": EducationKind.CERTIFICATE,
        "start_date": None,
        "end_date": date(2024, 5, 31),
    },
    {
        "institution": "École Supérieure des Technologies et de Gestion University, Benin",
        "qualification": "Bachelor's Degree, Computer Systems & Software (Second Class Upper)",
        "kind": EducationKind.DEGREE,
        "start_date": None,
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
        "qualification": "NYSC Certificate of National Service",
        "kind": EducationKind.CERTIFICATE,
        "start_date": None,
        "end_date": date(2023, 3, 31),
    },
]


@dataclass
class SeedResult:
    created: dict[str, int] = field(default_factory=dict)
    updated: dict[str, int] = field(default_factory=dict)
    hidden: dict[str, int] = field(default_factory=dict)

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


def _hide_others[M: OrderedMixin](
    db: Session, model: type[M], keep: list[M], result: SeedResult
) -> None:
    """Hide visible rows of `model` that are not in `keep`."""
    kept = {id(row) for row in keep}
    for row in db.scalars(select(model).where(model.visible.is_(True))):
        if id(row) not in kept:
            row.visible = False
            result.count(result.hidden, model.__tablename__)


def seed(db: Session, *, update: bool = False, prune: bool = False) -> SeedResult:
    result = SeedResult()
    kept: dict[type[OrderedMixin], list[Any]] = {
        Stat: [],
        Project: [],
        Experience: [],
        Skill: [],
        Education: [],
    }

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
        row = _upsert(db, Stat, ["label"], {**stat, "order": i}, update=update, result=result)
        kept[Stat].append(row)

    for i, project in enumerate(PROJECTS):
        values = {**project, "order": i}
        kept[Project].append(_upsert(db, Project, ["slug"], values, update=update, result=result))

    for i, job in enumerate(EXPERIENCE):
        values = {**job, "order": i}
        kept[Experience].append(
            _upsert(db, Experience, ["company", "role"], values, update=update, result=result)
        )

    order = 0
    for category, skills in SKILLS.items():
        for name, icon in skills:
            values = {"name": name, "category": category, "icon_slug": icon, "order": order}
            kept[Skill].append(
                _upsert(db, Skill, ["category", "name"], values, update=update, result=result)
            )
            order += 1

    for i, edu in enumerate(EDUCATION):
        values = {**edu, "order": i}
        kept[Education].append(
            _upsert(
                db,
                Education,
                ["institution", "qualification"],
                values,
                update=update,
                result=result,
            )
        )

    if prune:
        db.flush()
        for model, rows in kept.items():
            _hide_others(db, model, rows, result)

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
        "--prune", action="store_true", help="hide rows that are no longer in the seed"
    )
    parser.add_argument(
        "--cv", type=Path, default=DEFAULT_CV_PATH, help=f"CV PDF (default: {DEFAULT_CV_PATH})"
    )
    args = parser.parse_args(argv)

    logging.basicConfig(level=logging.INFO, format="%(message)s")
    with SessionLocal() as db:
        result = seed(db, update=args.update, prune=args.prune)
        cv_url = seed_cv(db, args.cv)
    if cv_url:
        logger.info("CV uploaded: %s", cv_url)

    created = ", ".join(f"{t}={n}" for t, n in result.created.items()) or "nothing"
    updated = ", ".join(f"{t}={n}" for t, n in result.updated.items()) or "nothing"
    hidden = ", ".join(f"{t}={n}" for t, n in result.hidden.items()) or "nothing"
    logger.info("Seed complete. Created: %s. Updated: %s. Hidden: %s.", created, updated, hidden)


if __name__ == "__main__":
    main()
