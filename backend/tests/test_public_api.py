from collections.abc import Iterator
from datetime import date

import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select, update
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.main import create_app
from app.models import Education, Experience, Project, Skill, Stat
from app.seed import EDUCATION, EXPERIENCE, PROJECTS, SKILLS, STATS

API = "/api/v1"
PUBLIC_ENDPOINTS = [
    "/profile",
    "/stats",
    "/projects",
    "/projects/ek-hub-store",
    "/experience",
    "/skills",
    "/education",
]


def _hide(db: Session, model: type, **where: object) -> None:
    db.execute(update(model).filter_by(**where).values(visible=False))
    db.commit()


# --- Profile ----------------------------------------------------------------------------


def test_profile(client: TestClient, seeded: Session) -> None:
    res = client.get(f"{API}/profile")
    assert res.status_code == 200
    body = res.json()
    assert body["name"] == "Adeloye Oreoluwa Oluwatomiwa"
    assert body["title"] == "Technical Lead & Full-Stack Software Engineer"
    assert body["github_url"] == "https://github.com/AdeloyeTomiwa"


def test_profile_404_when_not_seeded(client: TestClient, db: Session) -> None:
    res = client.get(f"{API}/profile")
    assert res.status_code == 404
    assert "Cache-Control" not in res.headers


# --- Stats ------------------------------------------------------------------------------


def test_stats_sorted_by_order(client: TestClient, seeded: Session) -> None:
    res = client.get(f"{API}/stats")
    assert res.status_code == 200
    assert [s["label"] for s in res.json()] == [s["label"] for s in STATS]


def test_stats_respect_custom_order_and_hide(client: TestClient, seeded: Session) -> None:
    seeded.execute(update(Stat).where(Stat.label == "Feature releases on time").values(order=-1))
    seeded.commit()
    _hide(seeded, Stat, label="Less downtime")

    labels = [s["label"] for s in client.get(f"{API}/stats").json()]

    assert labels[0] == "Feature releases on time"
    assert "Less downtime" not in labels
    assert len(labels) == len(STATS) - 1


# --- Projects ---------------------------------------------------------------------------


def test_projects_list_is_ordered_cards_without_body(client: TestClient, seeded: Session) -> None:
    res = client.get(f"{API}/projects")
    assert res.status_code == 200
    projects = res.json()
    assert [p["slug"] for p in projects] == [p["slug"] for p in PROJECTS]
    assert all("body" not in p for p in projects)
    assert projects[0]["tech_stack"] == PROJECTS[0]["tech_stack"]


def test_projects_list_hides_invisible(client: TestClient, seeded: Session) -> None:
    _hide(seeded, Project, slug="veer")
    slugs = [p["slug"] for p in client.get(f"{API}/projects").json()]
    assert "veer" not in slugs
    assert len(slugs) == len(PROJECTS) - 1


def test_project_detail_includes_case_study(client: TestClient, seeded: Session) -> None:
    res = client.get(f"{API}/projects/ek-hub-store")
    assert res.status_code == 200
    body = res.json()
    assert body["title"] == "EK-Hub Store"
    assert "## Results" in body["body"]
    assert body["metrics"] == ["25% increase in customer engagement in the first month"]


def test_project_detail_unknown_slug_404(client: TestClient, seeded: Session) -> None:
    res = client.get(f"{API}/projects/does-not-exist")
    assert res.status_code == 404
    assert res.json() == {"detail": "Project not found"}


def test_project_detail_hidden_project_404(client: TestClient, seeded: Session) -> None:
    _hide(seeded, Project, slug="veer")
    assert client.get(f"{API}/projects/resuglow").status_code == 404


# --- Experience -------------------------------------------------------------------------


def test_experience_newest_first(client: TestClient, seeded: Session) -> None:
    res = client.get(f"{API}/experience")
    assert res.status_code == 200
    jobs = res.json()
    assert jobs[0]["company"] == "Cryptware Systems Limited"
    assert jobs[0]["end_date"] is None
    starts = [date.fromisoformat(j["start_date"]) for j in jobs]
    assert starts == sorted(starts, reverse=True)


def test_experience_ignores_order_field_for_date_sort(client: TestClient, seeded: Session) -> None:
    # Even if an admin puts the oldest job first by `order`, newest still leads.
    seeded.execute(
        update(Experience).where(Experience.company == "Folbim High School").values(order=-10)
    )
    seeded.commit()
    jobs = client.get(f"{API}/experience").json()
    assert jobs[0]["company"] == "Cryptware Systems Limited"
    assert jobs[-1]["company"] == "Folbim High School"


def test_experience_hides_invisible(client: TestClient, seeded: Session) -> None:
    _hide(seeded, Experience, company="Beaconade Network Limited")
    companies = [j["company"] for j in client.get(f"{API}/experience").json()]
    assert "Beaconade Network Limited" not in companies
    assert len(companies) == len(EXPERIENCE) - 1


# --- Skills -----------------------------------------------------------------------------


def test_skills_grouped_by_category_in_order(client: TestClient, seeded: Session) -> None:
    res = client.get(f"{API}/skills")
    assert res.status_code == 200
    groups = res.json()
    assert [g["category"] for g in groups] == list(SKILLS)
    for group in groups:
        expected = [name for name, _ in SKILLS[group["category"]]]
        assert [s["name"] for s in group["skills"]] == expected


def test_skills_drop_hidden_skills_and_empty_groups(client: TestClient, seeded: Session) -> None:
    _hide(seeded, Skill, name="jQuery")
    _hide(seeded, Skill, category="Languages")

    groups = {g["category"]: g["skills"] for g in client.get(f"{API}/skills").json()}

    assert "Languages" not in groups
    assert "jQuery" not in [s["name"] for s in groups["Frontend"]]


# --- Education --------------------------------------------------------------------------


def test_education_sorted_by_order(client: TestClient, seeded: Session) -> None:
    res = client.get(f"{API}/education")
    assert res.status_code == 200
    assert [e["qualification"] for e in res.json()] == [e["qualification"] for e in EDUCATION]


def test_education_hides_invisible(client: TestClient, seeded: Session) -> None:
    _hide(seeded, Education, qualification="NYSC Discharge Certificate")
    quals = [e["qualification"] for e in client.get(f"{API}/education").json()]
    assert "NYSC Discharge Certificate" not in quals


# --- Cross-cutting ----------------------------------------------------------------------


@pytest.mark.parametrize("path", PUBLIC_ENDPOINTS)
def test_read_endpoints_are_publicly_cacheable(
    client: TestClient, seeded: Session, path: str
) -> None:
    res = client.get(f"{API}{path}")
    assert res.status_code == 200
    assert res.headers["Cache-Control"] == "public, max-age=300"


def test_health_is_not_cached(client: TestClient) -> None:
    assert client.get(f"{API}/health").headers["Cache-Control"] == "no-store"


def test_empty_database_returns_empty_lists(client: TestClient, db: Session) -> None:
    for path in ("/stats", "/projects", "/experience", "/skills", "/education"):
        res = client.get(f"{API}{path}")
        assert res.status_code == 200
        assert res.json() == []


def test_hidden_rows_still_exist_in_db(seeded: Session) -> None:
    _hide(seeded, Project, slug="veer")
    assert seeded.scalars(select(Project).where(Project.slug == "veer")).one()


@pytest.fixture
def cors_client(monkeypatch: pytest.MonkeyPatch) -> Iterator[TestClient]:
    monkeypatch.setenv("FRONTEND_ORIGINS", "https://oluwatomiwa.dev, http://localhost:5180/")
    get_settings.cache_clear()
    try:
        yield TestClient(create_app())
    finally:
        get_settings.cache_clear()


def test_cors_allows_only_frontend_origins(cors_client: TestClient, seeded: Session) -> None:
    for origin in ("https://oluwatomiwa.dev", "http://localhost:5180"):
        res = cors_client.get(f"{API}/stats", headers={"Origin": origin})
        assert res.headers["access-control-allow-origin"] == origin

    res = cors_client.get(f"{API}/stats", headers={"Origin": "https://evil.example"})
    assert "access-control-allow-origin" not in res.headers


def test_cors_preflight_rejects_unknown_origin(cors_client: TestClient) -> None:
    headers = {"Origin": "https://evil.example", "Access-Control-Request-Method": "GET"}
    assert cors_client.options(f"{API}/stats", headers=headers).status_code == 400


def test_wildcard_origin_is_rejected(monkeypatch: pytest.MonkeyPatch) -> None:
    monkeypatch.setenv("FRONTEND_ORIGINS", "*")
    get_settings.cache_clear()
    try:
        with pytest.raises(ValueError, match="FRONTEND_ORIGINS"):
            get_settings()
    finally:
        monkeypatch.delenv("FRONTEND_ORIGINS")
        get_settings.cache_clear()
