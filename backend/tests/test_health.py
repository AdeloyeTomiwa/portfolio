from collections.abc import Iterator

from fastapi.testclient import TestClient
from sqlalchemy.exc import OperationalError

from app.core.database import get_db
from app.main import app

client = TestClient(app)


def test_health_ok() -> None:
    res = client.get("/api/v1/health")
    assert res.status_code == 200
    body = res.json()
    assert body["status"] == "ok"
    assert body["database"] == "ok"
    assert body["version"]


def test_health_reports_database_down() -> None:
    class BrokenSession:
        def execute(self, *_: object) -> None:
            raise OperationalError("SELECT 1", {}, Exception("db down"))

    def broken_db() -> Iterator[BrokenSession]:
        yield BrokenSession()

    app.dependency_overrides[get_db] = broken_db
    try:
        res = client.get("/api/v1/health")
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 503
    assert res.json() == {
        "status": "degraded",
        "version": "0.1.0",
        "commit": "",
        "database": "error",
    }


def test_health_answers_head_for_uptime_monitors() -> None:
    res = client.head("/api/v1/health")
    assert res.status_code == 200
    assert res.content == b""


def test_liveness_does_not_touch_the_database() -> None:
    class NoDatabase:
        def execute(self, *_: object) -> None:
            raise AssertionError("liveness must not query the database")

    def no_db() -> Iterator[NoDatabase]:
        yield NoDatabase()

    app.dependency_overrides[get_db] = no_db
    try:
        res = client.get("/api/v1/health/live")
        head = client.head("/api/v1/health/live")
    finally:
        app.dependency_overrides.clear()

    assert res.status_code == 200
    assert res.json() == {"status": "ok", "commit": ""}
    assert res.headers["cache-control"] == "no-store"
    assert head.status_code == 200
