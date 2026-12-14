"""Public read endpoints: /profile, /stats, /projects, /experience, /skills, /education,
/testimonials."""

from fastapi import APIRouter, Depends, HTTPException, status

from app.api.deps import DbSession, public_cache
from app.schemas import (
    EducationRead,
    ExperienceRead,
    ProfileRead,
    ProjectRead,
    ProjectSummaryRead,
    SkillGroup,
    SkillRead,
    StatRead,
    TestimonialRead,
)
from app.services import content

router = APIRouter(tags=["public"], dependencies=[Depends(public_cache)])

NOT_FOUND = {status.HTTP_404_NOT_FOUND: {"description": "Not found"}}


@router.get("/profile", response_model=ProfileRead, responses=NOT_FOUND)
def get_profile(db: DbSession) -> ProfileRead:
    profile = content.get_profile(db)
    if profile is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not set up yet")
    return ProfileRead.model_validate(profile)


@router.get("/stats", response_model=list[StatRead])
def list_stats(db: DbSession) -> list[StatRead]:
    return [StatRead.model_validate(s) for s in content.list_stats(db)]


@router.get("/projects", response_model=list[ProjectSummaryRead])
def list_projects(db: DbSession) -> list[ProjectSummaryRead]:
    """Project cards. The Markdown case study is only returned by /projects/{slug}."""
    return [ProjectSummaryRead.model_validate(p) for p in content.list_projects(db)]


@router.get("/projects/{slug}", response_model=ProjectRead, responses=NOT_FOUND)
def get_project(slug: str, db: DbSession) -> ProjectRead:
    project = content.get_project_by_slug(db, slug)
    if project is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Project not found")
    return ProjectRead.model_validate(project)


@router.get("/experience", response_model=list[ExperienceRead])
def list_experience(db: DbSession) -> list[ExperienceRead]:
    return [ExperienceRead.model_validate(e) for e in content.list_experience(db)]


@router.get("/skills", response_model=list[SkillGroup])
def list_skills(db: DbSession) -> list[SkillGroup]:
    return [
        SkillGroup(category=category, skills=[SkillRead.model_validate(s) for s in skills])
        for category, skills in content.list_skill_groups(db)
    ]


@router.get("/education", response_model=list[EducationRead])
def list_education(db: DbSession) -> list[EducationRead]:
    return [EducationRead.model_validate(e) for e in content.list_education(db)]


@router.get("/testimonials", response_model=list[TestimonialRead])
def list_testimonials(db: DbSession) -> list[TestimonialRead]:
    return [TestimonialRead.model_validate(t) for t in content.list_testimonials(db)]
