from datetime import date

import pytest
from pydantic import ValidationError

from app.schemas import (
    AdminUserRead,
    ContactMessageCreate,
    ExperienceUpdate,
    ProfileUpdate,
    ProjectCreate,
)


def _project(**overrides: object) -> dict[str, object]:
    return {"slug": "my-project", "title": "My project", "summary": "One line.", **overrides}


def test_project_slug_must_be_kebab_case() -> None:
    ProjectCreate.model_validate(_project())
    with pytest.raises(ValidationError):
        ProjectCreate.model_validate(_project(slug="My Project"))


def test_urls_accept_http_and_site_paths_only() -> None:
    ProjectCreate.model_validate(_project(live_url="https://example.com", images=["/media/a.webp"]))
    for bad in ("javascript:alert(1)", "//evil.example", "not a url"):
        with pytest.raises(ValidationError):
            ProjectCreate.model_validate(_project(live_url=bad))


def test_end_date_cannot_precede_start_date() -> None:
    with pytest.raises(ValidationError, match="end_date"):
        ExperienceUpdate(start_date=date(2024, 5, 1), end_date=date(2024, 1, 1))


def test_update_schemas_allow_partial_payloads() -> None:
    assert ProfileUpdate(headline="New").model_dump(exclude_unset=True) == {"headline": "New"}


def test_contact_message_limit_is_5000_chars() -> None:
    base = {"name": "Ada", "email": "ada@example.com"}
    ContactMessageCreate.model_validate({**base, "message": "x" * 5000})
    with pytest.raises(ValidationError):
        ContactMessageCreate.model_validate({**base, "message": "x" * 5001})


def test_admin_read_never_exposes_password_hash() -> None:
    assert "password_hash" not in AdminUserRead.model_fields
