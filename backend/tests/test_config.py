import pytest

from app.core.config import Settings

STRONG_SECRET = "x" * 40


def make(monkeypatch: pytest.MonkeyPatch, **env: str) -> Settings:
    for name in ("GIT_COMMIT", "RENDER_GIT_COMMIT"):
        monkeypatch.delenv(name, raising=False)
    for name, value in env.items():
        monkeypatch.setenv(name, value)
    return Settings(_env_file=None)  # type: ignore[call-arg]


@pytest.mark.parametrize(
    "url",
    [
        "postgres://u:p@ep-cool-1.eu-central-1.aws.neon.tech/db?sslmode=require",
        "postgresql://u:p@ep-cool-1.eu-central-1.aws.neon.tech/db?sslmode=require",
        "postgresql+psycopg://u:p@ep-cool-1.eu-central-1.aws.neon.tech/db?sslmode=require",
    ],
)
def test_postgres_urls_use_psycopg(monkeypatch: pytest.MonkeyPatch, url: str) -> None:
    settings = make(monkeypatch, DATABASE_URL=url)
    assert settings.database_url == (
        "postgresql+psycopg://u:p@ep-cool-1.eu-central-1.aws.neon.tech/db?sslmode=require"
    )


def test_sqlite_url_untouched(monkeypatch: pytest.MonkeyPatch) -> None:
    assert make(monkeypatch, DATABASE_URL="sqlite:///./x.db").database_url == "sqlite:///./x.db"


def test_commit_from_render_or_generic_env(monkeypatch: pytest.MonkeyPatch) -> None:
    assert make(monkeypatch).git_commit == ""
    assert make(monkeypatch, RENDER_GIT_COMMIT="abc123").git_commit == "abc123"
    assert make(monkeypatch, GIT_COMMIT="def456").git_commit == "def456"


def test_no_production_warnings_outside_production(monkeypatch: pytest.MonkeyPatch) -> None:
    assert make(monkeypatch, ENVIRONMENT="development").production_warnings() == []


def test_production_warnings_list_missing_services(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = make(
        monkeypatch,
        ENVIRONMENT="production",
        JWT_SECRET=STRONG_SECRET,
        DATABASE_URL="sqlite:///./x.db",
        FRONTEND_ORIGINS="http://example.dev",
        CLOUDINARY_URL="",
        RESEND_API_KEY="",
        CONTACT_TO_EMAIL="",
        TURNSTILE_SECRET="",
        IP_HASH_SECRET="",
    )
    warnings = " | ".join(settings.production_warnings())
    for expected in (
        "SQLite",
        "CLOUDINARY_URL",
        "RESEND_API_KEY",
        "CONTACT_TO_EMAIL",
        "TURNSTILE_SECRET",
        "IP_HASH_SECRET",
        "http://",
    ):
        assert expected in warnings


def test_complete_production_config_has_no_warnings(monkeypatch: pytest.MonkeyPatch) -> None:
    settings = make(
        monkeypatch,
        ENVIRONMENT="production",
        JWT_SECRET=STRONG_SECRET,
        DATABASE_URL="postgresql://u:p@db.example.com/portfolio",
        FRONTEND_ORIGINS="https://example.dev,https://www.example.dev",
        CLOUDINARY_URL="cloudinary://key:secret@cloud",
        RESEND_API_KEY="re_test",
        CONTACT_TO_EMAIL="owner@example.dev",
        TURNSTILE_SECRET="0x4AAA",
        IP_HASH_SECRET="y" * 40,
    )
    assert settings.production_warnings() == []
