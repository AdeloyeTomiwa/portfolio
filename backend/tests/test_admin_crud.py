from typing import Any

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.models import ContactMessage, MessageStatus, Project, Stat

ADMIN = "/api/v1/admin"
PUBLIC = "/api/v1"

NEW_PROJECT = {
    "slug": "new-api",
    "title": "New API",
    "summary": "A new FastAPI service.",
    "body": "## Problem\n\nSomething.",
    "tech_stack": ["Python", "FastAPI"],
    "repo_url": "https://github.com/AdeloyeTomiwa/new-api",
}


# --- Create / update / delete -------------------------------------------------------------


def test_project_create_update_delete(
    client: TestClient, seeded: Session, auth_headers: dict[str, str]
) -> None:
    created = client.post(f"{ADMIN}/projects", json=NEW_PROJECT, headers=auth_headers)
    assert created.status_code == 201, created.text
    project = created.json()
    assert project["slug"] == "new-api"
    assert project["visible"] is True

    # Shows up publicly
    assert client.get(f"{PUBLIC}/projects/new-api").status_code == 200

    updated = client.put(
        f"{ADMIN}/projects/{project['id']}",
        json={"title": "Renamed API", "visible": False},
        headers=auth_headers,
    )
    assert updated.status_code == 200
    assert updated.json()["title"] == "Renamed API"
    assert updated.json()["summary"] == NEW_PROJECT["summary"]  # untouched field kept

    # Hidden: gone from public, still in admin list
    assert client.get(f"{PUBLIC}/projects/new-api").status_code == 404
    admin_slugs = [p["slug"] for p in client.get(f"{ADMIN}/projects", headers=auth_headers).json()]
    assert "new-api" in admin_slugs

    deleted = client.delete(f"{ADMIN}/projects/{project['id']}", headers=auth_headers)
    assert deleted.status_code == 204
    assert seeded.scalars(select(Project).where(Project.slug == "new-api")).first() is None
    assert client.get(f"{ADMIN}/projects/{project['id']}", headers=auth_headers).status_code == 404


@pytest.mark.parametrize(
    ("resource", "payload", "change"),
    [
        ("stats", {"label": "Users served", "value": 1000, "suffix": "+"}, {"value": 1200}),
        (
            "experience",
            {"company": "Acme", "role": "Engineer", "start_date": "2020-01-01", "bullets": ["x"]},
            {"role": "Senior Engineer"},
        ),
        ("skills", {"name": "Docker", "category": "Tools and methods"}, {"icon_slug": "docker"}),
        (
            "education",
            {"institution": "Uni", "qualification": "MSc", "kind": "degree"},
            {"kind": "certificate"},
        ),
    ],
)
def test_crud_for_every_list_resource(
    client: TestClient,
    db: Session,
    auth_headers: dict[str, str],
    resource: str,
    payload: dict[str, Any],
    change: dict[str, Any],
) -> None:
    created = client.post(f"{ADMIN}/{resource}", json=payload, headers=auth_headers)
    assert created.status_code == 201, created.text
    item_id = created.json()["id"]

    fetched = client.get(f"{ADMIN}/{resource}/{item_id}", headers=auth_headers)
    assert fetched.status_code == 200

    updated = client.put(f"{ADMIN}/{resource}/{item_id}", json=change, headers=auth_headers)
    assert updated.status_code == 200, updated.text
    for key, value in change.items():
        assert updated.json()[key] == value

    assert client.delete(f"{ADMIN}/{resource}/{item_id}", headers=auth_headers).status_code == 204
    assert client.get(f"{ADMIN}/{resource}", headers=auth_headers).json() == []


def test_duplicate_slug_is_409(
    client: TestClient, seeded: Session, auth_headers: dict[str, str]
) -> None:
    res = client.post(
        f"{ADMIN}/projects", json={**NEW_PROJECT, "slug": "veer"}, headers=auth_headers
    )
    assert res.status_code == 409


def test_update_unknown_id_is_404(
    client: TestClient, auth_headers: dict[str, str], db: Session
) -> None:
    assert (
        client.put(f"{ADMIN}/stats/999", json={"value": 1}, headers=auth_headers).status_code == 404
    )
    assert client.delete(f"{ADMIN}/stats/999", headers=auth_headers).status_code == 404


def test_update_rejects_null_for_required_field(
    client: TestClient, seeded: Session, auth_headers: dict[str, str]
) -> None:
    project = seeded.scalars(select(Project)).first()
    assert project is not None
    res = client.put(f"{ADMIN}/projects/{project.id}", json={"title": None}, headers=auth_headers)
    assert res.status_code == 422


def test_update_checks_dates_against_stored_values(
    client: TestClient, seeded: Session, auth_headers: dict[str, str]
) -> None:
    project = seeded.scalars(select(Project).where(Project.slug == "ek-hub-store")).one()
    # Stored start_date is 2024-09-01; sending only an earlier end_date must fail.
    res = client.put(
        f"{ADMIN}/projects/{project.id}", json={"end_date": "2020-01-01"}, headers=auth_headers
    )
    assert res.status_code == 422
    assert "end_date" in res.json()["detail"]


def test_invalid_payload_is_422(
    client: TestClient, auth_headers: dict[str, str], db: Session
) -> None:
    res = client.post(
        f"{ADMIN}/projects",
        json={**NEW_PROJECT, "live_url": "javascript:alert(1)"},
        headers=auth_headers,
    )
    assert res.status_code == 422


# --- Reorder ------------------------------------------------------------------------------


def test_reorder_sets_order_from_position(
    client: TestClient, seeded: Session, auth_headers: dict[str, str]
) -> None:
    ids = [s.id for s in seeded.scalars(select(Stat).order_by(Stat.order))]
    new_ids = list(reversed(ids))

    res = client.patch(f"{ADMIN}/stats/reorder", json={"ids": new_ids}, headers=auth_headers)

    assert res.status_code == 200
    assert [s["id"] for s in res.json()] == new_ids
    assert [s["order"] for s in res.json()] == list(range(len(ids)))
    public_labels = [s["label"] for s in client.get(f"{PUBLIC}/stats").json()]
    assert public_labels[0] == "Feature releases on time"


@pytest.mark.parametrize(
    "bad_ids",
    [
        pytest.param("subset", id="missing ids"),
        pytest.param("unknown", id="unknown id"),
        pytest.param("dupes", id="duplicate ids"),
    ],
)
def test_reorder_rejects_incomplete_or_bad_id_lists(
    client: TestClient, seeded: Session, auth_headers: dict[str, str], bad_ids: str
) -> None:
    ids = [s.id for s in seeded.scalars(select(Stat))]
    payload = {
        "subset": ids[:-1],
        "unknown": [*ids, 99999],
        "dupes": [*ids, ids[0]],
    }[bad_ids]
    res = client.patch(f"{ADMIN}/stats/reorder", json={"ids": payload}, headers=auth_headers)
    assert res.status_code == 422


# --- Profile ------------------------------------------------------------------------------


def test_profile_get_update_and_single_row(
    client: TestClient, seeded: Session, auth_headers: dict[str, str]
) -> None:
    assert client.get(f"{ADMIN}/profile", headers=auth_headers).status_code == 200

    res = client.put(
        f"{ADMIN}/profile", json={"headline": "I build APIs that scale."}, headers=auth_headers
    )
    assert res.status_code == 200
    assert client.get(f"{PUBLIC}/profile").json()["headline"] == "I build APIs that scale."

    again = client.get(f"{ADMIN}/profile", headers=auth_headers).json()
    create = client.post(f"{ADMIN}/profile", json=_profile_payload(again), headers=auth_headers)
    assert create.status_code == 409


def test_profile_create_then_delete(
    client: TestClient, auth_headers: dict[str, str], db: Session
) -> None:
    assert client.get(f"{ADMIN}/profile", headers=auth_headers).status_code == 404
    assert (
        client.put(f"{ADMIN}/profile", json={"headline": "x"}, headers=auth_headers).status_code
        == 404
    )

    payload = {
        "name": "Ada",
        "title": "Engineer",
        "headline": "Hi",
        "about": "About me.",
        "location": "Lagos",
        "email": "ada@example.com",
    }
    assert client.post(f"{ADMIN}/profile", json=payload, headers=auth_headers).status_code == 201
    assert client.delete(f"{ADMIN}/profile", headers=auth_headers).status_code == 204
    assert client.get(f"{PUBLIC}/profile").status_code == 404


def _profile_payload(profile: dict[str, Any]) -> dict[str, Any]:
    keys = ("name", "title", "headline", "about", "location", "email")
    return {k: profile[k] for k in keys}


# --- Messages -----------------------------------------------------------------------------


def _add_messages(db: Session) -> list[ContactMessage]:
    rows = [
        ContactMessage(name=f"Visitor {i}", email=f"v{i}@example.com", message=f"Hello {i}")
        for i in range(3)
    ]
    db.add_all(rows)
    db.commit()
    return rows


def test_messages_list_mark_read_and_archive(
    client: TestClient, db: Session, auth_headers: dict[str, str]
) -> None:
    first, second, _ = _add_messages(db)

    inbox = client.get(f"{ADMIN}/messages", headers=auth_headers).json()
    assert len(inbox) == 3
    assert {m["status"] for m in inbox} == {"new"}

    read = client.patch(
        f"{ADMIN}/messages/{first.id}", json={"status": "read"}, headers=auth_headers
    )
    assert read.status_code == 200
    assert read.json()["status"] == "read"

    client.patch(f"{ADMIN}/messages/{second.id}", json={"status": "archived"}, headers=auth_headers)

    inbox = client.get(f"{ADMIN}/messages", headers=auth_headers).json()
    assert second.id not in [m["id"] for m in inbox]  # archived hidden by default

    archived = client.get(f"{ADMIN}/messages?status=archived", headers=auth_headers).json()
    assert [m["id"] for m in archived] == [second.id]

    db.refresh(first)
    assert first.status == MessageStatus.READ


def test_messages_pagination_and_bad_input(
    client: TestClient, db: Session, auth_headers: dict[str, str]
) -> None:
    _add_messages(db)
    assert len(client.get(f"{ADMIN}/messages?limit=2", headers=auth_headers).json()) == 2
    assert len(client.get(f"{ADMIN}/messages?limit=2&offset=2", headers=auth_headers).json()) == 1
    assert client.get(f"{ADMIN}/messages?status=spam", headers=auth_headers).status_code == 422
    bad = client.patch(f"{ADMIN}/messages/1", json={"status": "deleted"}, headers=auth_headers)
    assert bad.status_code == 422
    missing = client.patch(f"{ADMIN}/messages/99999", json={"status": "read"}, headers=auth_headers)
    assert missing.status_code == 404


def test_admin_responses_are_not_cached(
    client: TestClient, db: Session, auth_headers: dict[str, str]
) -> None:
    assert client.get(f"{ADMIN}/stats", headers=auth_headers).headers["cache-control"] == "no-store"
