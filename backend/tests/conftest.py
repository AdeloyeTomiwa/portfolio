"""Test setup: a throwaway database built by the real Alembic migrations.

SQLite in a temp folder by default. Set TEST_DATABASE_URL to run against PostgreSQL instead
(CI does); that database is emptied after every test, so never point it at real data.
"""

import os
import tempfile
from collections.abc import Iterator
from pathlib import Path

import pytest

# Must be set before any app module reads settings.
_TMP_DIR = Path(tempfile.mkdtemp(prefix="portfolio-tests-"))
os.environ["DATABASE_URL"] = os.environ.get("TEST_DATABASE_URL") or (
    f"sqlite:///{(_TMP_DIR / 'test.db').as_posix()}"
)
os.environ["ENVIRONMENT"] = "test"
os.environ["BCRYPT_ROUNDS"] = "4"  # fast hashing in tests only
os.environ.pop("ADMIN_EMAIL", None)
os.environ.pop("ADMIN_PASSWORD", None)
for _var in ("GIT_COMMIT", "RENDER_GIT_COMMIT"):
    os.environ.pop(_var, None)
os.environ["UPLOAD_DIR"] = str(_TMP_DIR / "uploads")
for _var in ("TURNSTILE_SECRET", "RESEND_API_KEY", "CONTACT_TO_EMAIL", "CLOUDINARY_URL"):
    os.environ[_var] = ""  # never call real services from tests, even if .env has keys

from alembic import command  # noqa: E402
from alembic.config import Config  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from sqlalchemy.orm import Session  # noqa: E402

from app.core.database import SessionLocal, engine  # noqa: E402
from app.core.rate_limit import limiter  # noqa: E402
from app.core.security import hash_password  # noqa: E402
from app.main import app  # noqa: E402
from app.models import AdminUser, Base  # noqa: E402
from app.seed import seed  # noqa: E402

BACKEND_DIR = Path(__file__).resolve().parents[1]

ADMIN_EMAIL = "owner@example.com"
ADMIN_PASSWORD = "correct horse battery staple"


@pytest.fixture(scope="session", autouse=True)
def _migrated_db() -> Iterator[None]:
    cfg = Config(str(BACKEND_DIR / "alembic.ini"))
    cfg.set_main_option("script_location", str(BACKEND_DIR / "alembic"))
    command.upgrade(cfg, "head")
    yield
    engine.dispose()


@pytest.fixture
def tmp_dir() -> Path:
    """Fresh temp directory. Used instead of pytest's tmp_path, whose shared base folder
    can be unwritable on Windows machines with several user accounts."""
    return Path(tempfile.mkdtemp(dir=_TMP_DIR))


@pytest.fixture(autouse=True)
def _reset_rate_limits() -> None:
    limiter.reset()


@pytest.fixture
def client() -> TestClient:
    # https so the Secure refresh cookie is stored and sent back, as in a real browser.
    return TestClient(app, base_url="https://testserver")


@pytest.fixture
def db() -> Iterator[Session]:
    """A session on a clean database: all tables are emptied after each test."""
    session = SessionLocal()
    try:
        yield session
    finally:
        session.rollback()
        for table in reversed(Base.metadata.sorted_tables):
            session.execute(table.delete())
        session.commit()
        session.close()


@pytest.fixture
def seeded(db: Session) -> Session:
    """The `db` session with the CV seed data loaded."""
    seed(db)
    return db


@pytest.fixture
def admin(db: Session) -> AdminUser:
    user = AdminUser(email=ADMIN_EMAIL, password_hash=hash_password(ADMIN_PASSWORD))
    db.add(user)
    db.commit()
    return user


def login(client: TestClient) -> dict[str, str]:
    res = client.post("/api/v1/auth/login", json={"email": ADMIN_EMAIL, "password": ADMIN_PASSWORD})
    assert res.status_code == 200, res.text
    return {"Authorization": f"Bearer {res.json()['access_token']}"}


@pytest.fixture
def auth_headers(client: TestClient, admin: AdminUser) -> dict[str, str]:
    return login(client)
