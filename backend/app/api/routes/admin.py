"""Owner-only admin API (PRD FR-9, FR-10). Every route requires a valid access token."""

from typing import Annotated, Any

from fastapi import APIRouter, Depends, HTTPException, Query, status
from pydantic import BaseModel

from app.api.deps import DbSession, get_current_admin, no_store
from app.models import (
    Education,
    Experience,
    MessageStatus,
    Profile,
    Project,
    Skill,
    Stat,
    Testimonial,
)
from app.models.base import Base
from app.schemas import (
    AdminProfileRead,
    AdminTestimonialRead,
    ContactMessageRead,
    ContactMessageUpdate,
    EducationCreate,
    EducationRead,
    EducationUpdate,
    ExperienceCreate,
    ExperienceRead,
    ExperienceUpdate,
    ProfileCreate,
    ProfileUpdate,
    ProjectCreate,
    ProjectRead,
    ProjectUpdate,
    SkillCreate,
    SkillRead,
    SkillUpdate,
    StatCreate,
    StatRead,
    StatUpdate,
    TestimonialCreate,
    TestimonialUpdate,
)
from app.schemas.common import ReorderRequest
from app.services import content, crud, messages

router = APIRouter(
    prefix="/admin",
    dependencies=[Depends(get_current_admin), Depends(no_store)],
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Missing or invalid access token"}},
)

NOT_FOUND = {status.HTTP_404_NOT_FOUND: {"description": "Not found"}}
CONFLICT = {status.HTTP_409_CONFLICT: {"description": "Duplicate unique value"}}


def _crud_router(
    name: str,
    model: type[Base],
    create_schema: type[BaseModel],
    update_schema: type[BaseModel],
    read_schema: type[BaseModel],
) -> APIRouter:
    """list / get / create / update / delete / reorder for one ordered resource."""
    r = APIRouter(prefix=f"/{name}", tags=[f"admin: {name}"])

    @r.get("", response_model=list[read_schema], summary=f"List all {name} (incl. hidden)")  # type: ignore[valid-type]
    def list_items(db: DbSession) -> list[Any]:
        return [read_schema.model_validate(o) for o in crud.list_all(db, model)]

    @r.patch("/reorder", response_model=list[read_schema], summary=f"Reorder {name}")  # type: ignore[valid-type]
    def reorder_items(body: ReorderRequest, db: DbSession) -> list[Any]:
        return [read_schema.model_validate(o) for o in crud.reorder(db, model, body.ids)]

    @r.get("/{item_id}", response_model=read_schema, responses=NOT_FOUND)
    def get_item(item_id: int, db: DbSession) -> Any:
        return read_schema.model_validate(crud.get_or_404(db, model, item_id))

    @r.post(
        "",
        response_model=read_schema,
        status_code=status.HTTP_201_CREATED,
        responses=CONFLICT,
    )
    def create_item(body: create_schema, db: DbSession) -> Any:  # type: ignore[valid-type]
        return read_schema.model_validate(crud.create(db, model, body.model_dump()))

    @r.put("/{item_id}", response_model=read_schema, responses=NOT_FOUND | CONFLICT)
    def update_item(item_id: int, body: update_schema, db: DbSession) -> Any:  # type: ignore[valid-type]
        """Partial update: only the fields you send are changed."""
        obj = crud.get_or_404(db, model, item_id)
        return read_schema.model_validate(crud.update(db, obj, body.model_dump(exclude_unset=True)))

    @r.delete("/{item_id}", status_code=status.HTTP_204_NO_CONTENT, responses=NOT_FOUND)
    def delete_item(item_id: int, db: DbSession) -> None:
        crud.delete(db, crud.get_or_404(db, model, item_id))

    return r


for _name, _model, _create, _update, _read in [
    ("stats", Stat, StatCreate, StatUpdate, StatRead),
    ("projects", Project, ProjectCreate, ProjectUpdate, ProjectRead),
    ("experience", Experience, ExperienceCreate, ExperienceUpdate, ExperienceRead),
    ("skills", Skill, SkillCreate, SkillUpdate, SkillRead),
    ("education", Education, EducationCreate, EducationUpdate, EducationRead),
    ("testimonials", Testimonial, TestimonialCreate, TestimonialUpdate, AdminTestimonialRead),
]:
    router.include_router(_crud_router(_name, _model, _create, _update, _read))


# --- Profile (single row) ----------------------------------------------------------------

profile_router = APIRouter(prefix="/profile", tags=["admin: profile"])


def _profile_or_404(db: DbSession) -> Profile:
    profile = content.get_profile(db)
    if profile is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "Profile not set up yet")
    return profile


@profile_router.get("", response_model=AdminProfileRead, responses=NOT_FOUND)
def get_profile(db: DbSession) -> AdminProfileRead:
    return AdminProfileRead.model_validate(_profile_or_404(db))


@profile_router.post(
    "", response_model=AdminProfileRead, status_code=status.HTTP_201_CREATED, responses=CONFLICT
)
def create_profile(body: ProfileCreate, db: DbSession) -> AdminProfileRead:
    if content.get_profile(db) is not None:
        raise HTTPException(status.HTTP_409_CONFLICT, "Profile already exists; use PUT")
    return AdminProfileRead.model_validate(crud.create(db, Profile, body.model_dump()))


@profile_router.put("", response_model=AdminProfileRead, responses=NOT_FOUND)
def update_profile(body: ProfileUpdate, db: DbSession) -> AdminProfileRead:
    """Partial update: only the fields you send are changed."""
    profile = _profile_or_404(db)
    return AdminProfileRead.model_validate(
        crud.update(db, profile, body.model_dump(exclude_unset=True))
    )


@profile_router.delete("", status_code=status.HTTP_204_NO_CONTENT, responses=NOT_FOUND)
def delete_profile(db: DbSession) -> None:
    crud.delete(db, _profile_or_404(db))


router.include_router(profile_router)


# --- Contact messages inbox --------------------------------------------------------------

messages_router = APIRouter(prefix="/messages", tags=["admin: messages"])


@messages_router.get("", response_model=list[ContactMessageRead])
def list_messages(
    db: DbSession,
    status_filter: Annotated[
        MessageStatus | None,
        Query(alias="status", description="Omit to get new + read (archived are hidden)"),
    ] = None,
    limit: Annotated[int, Query(ge=1, le=200)] = 50,
    offset: Annotated[int, Query(ge=0)] = 0,
) -> list[ContactMessageRead]:
    rows = messages.list_messages(db, status_filter, limit, offset)
    return [ContactMessageRead.model_validate(m) for m in rows]


@messages_router.patch("/{message_id}", response_model=ContactMessageRead, responses=NOT_FOUND)
def update_message(
    message_id: int, body: ContactMessageUpdate, db: DbSession
) -> ContactMessageRead:
    """Mark a message read, archived, or back to new."""
    return ContactMessageRead.model_validate(messages.set_status(db, message_id, body.status))


router.include_router(messages_router)
