from sqlalchemy import func, select
from sqlalchemy.orm import Session

from app import seed as seed_module
from app.models import Education, Experience, Profile, Project, Skill, Stat
from app.schemas import (
    EducationRead,
    ExperienceRead,
    ProfileRead,
    ProjectCreate,
    ProjectRead,
    SkillRead,
    StatRead,
)
from app.seed import EDUCATION, EXPERIENCE, PROJECTS, SKILLS, STATS, seed

MODELS = [Profile, Stat, Project, Experience, Skill, Education]


def _counts(db: Session) -> dict[str, int]:
    return {m.__tablename__: db.scalar(select(func.count()).select_from(m)) or 0 for m in MODELS}


def test_seed_fills_every_table(db: Session) -> None:
    result = seed(db)

    assert _counts(db) == {
        "profile": 1,
        "stats": len(STATS),
        "projects": len(PROJECTS),
        "experience": len(EXPERIENCE),
        "skills": sum(len(v) for v in SKILLS.values()),
        "education": len(EDUCATION),
    }
    assert result.created["projects"] == 4
    assert result.updated == {}


def test_seed_is_idempotent(db: Session) -> None:
    seed(db)
    before = _counts(db)

    second = seed(db)

    assert _counts(db) == before
    assert second.created == {}
    assert second.updated == {}


def test_seed_keeps_admin_edits_unless_update(db: Session) -> None:
    seed(db)
    stat = db.scalars(select(Stat).where(Stat.label == "Projects shipped")).one()
    stat.value = 7
    db.commit()

    seed(db)
    db.refresh(stat)
    assert stat.value == 7

    result = seed(db, update=True)
    db.refresh(stat)
    assert stat.value == 4
    assert result.updated["stats"] == len(STATS)


def test_seeded_content_matches_cv(db: Session) -> None:
    seed(db)

    profile = db.scalars(select(Profile)).one()
    assert profile.email == "adeloyeoluwatomiwa@gmail.com"
    assert profile.title == "Full Stack Software Engineer"

    stats = {s.label: (s.value, s.suffix) for s in db.scalars(select(Stat))}
    assert stats["Projects shipped"] == (4, "")
    assert {v for v, _ in stats.values()} == {25, 30, 50, 4}

    jobs = db.scalars(select(Experience).order_by(Experience.order)).all()
    assert jobs[0].company == "Crestbeam Nigeria Limited"
    assert jobs[0].end_date is None
    tech = {j.company for j in jobs if j.is_tech}
    assert {"AtGlobal Marketing Limited", "Folbim High School"} <= tech

    slugs = {p.slug for p in db.scalars(select(Project))}
    assert slugs == {"ek-hub-speakers", "resuglow", "healthcare-and-co", "portfolio"}
    for p in db.scalars(select(Project)):
        for heading in ("## Problem", "## My role", "## Stack", "## What I built", "## Results"):
            assert heading in p.body, f"{p.slug} body is missing {heading}"


def test_seed_data_passes_create_schemas() -> None:
    for project in PROJECTS:
        ProjectCreate.model_validate(project)


def test_read_schemas_load_from_orm(db: Session) -> None:
    seed(db)
    ProfileRead.model_validate(db.scalars(select(Profile)).one())
    for read, model in [
        (StatRead, Stat),
        (ProjectRead, Project),
        (ExperienceRead, Experience),
        (SkillRead, Skill),
        (EducationRead, Education),
    ]:
        for row in db.scalars(select(model)):
            read.model_validate(row)


def test_main_runs_against_configured_database(db: Session) -> None:
    seed_module.main([])
    seed_module.main(["--update"])
    assert _counts(db)["projects"] == 4
