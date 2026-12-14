import re
from functools import lru_cache
from pathlib import Path
from typing import Literal, Self

from pydantic import AliasChoices, Field, SecretStr, field_validator, model_validator
from pydantic_settings import BaseSettings, SettingsConfigDict

BACKEND_DIR = Path(__file__).resolve().parents[2]

DEFAULT_JWT_SECRET = "change-me-in-env"  # noqa: S105 - placeholder, rejected in production


class Settings(BaseSettings):
    """App settings, read from environment variables (and backend/.env in dev)."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Portfolio API"
    app_version: str = "0.1.0"
    environment: Literal["development", "test", "production"] = "development"
    api_prefix: str = "/api/v1"
    # Commit being served (shown by /health; the deploy job waits for it). Render sets
    # RENDER_GIT_COMMIT automatically; elsewhere set GIT_COMMIT.
    git_commit: str = Field(
        default="", validation_alias=AliasChoices("GIT_COMMIT", "RENDER_GIT_COMMIT")
    )

    # SQLite for local dev; docker-compose and production use PostgreSQL.
    database_url: str = "sqlite:///./portfolio.db"

    # FRONTEND_ORIGINS: comma-separated browser origins allowed by CORS. Nothing else is allowed.
    frontend_origins: str = "http://localhost:5180"

    # Auth (PRD FR-8). JWT_SECRET must be overridden in production.
    jwt_secret: SecretStr = Field(default=SecretStr(DEFAULT_JWT_SECRET), min_length=16)
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 15
    refresh_token_days: int = 7
    refresh_cookie_name: str = "refresh_token"
    bcrypt_rounds: int = Field(default=12, ge=4, le=16)
    login_rate_limit: str = "5/minute"

    # Used only by `python -m app.create_admin`.
    admin_email: str | None = None
    admin_password: SecretStr | None = None

    # Contact form (PRD FR-3, FR-4, FR-15).
    contact_rate_limit: str = "5/hour"
    testimonial_rate_limit: str = "3/hour"
    # Cloudflare Turnstile secret. Unset = verification skipped (local dev only).
    turnstile_secret: SecretStr | None = None
    # Key for the HMAC-SHA256 of visitor IPs. Falls back to JWT_SECRET when unset.
    ip_hash_secret: SecretStr | None = None

    # Email via Resend. Unset RESEND_API_KEY = emails are logged instead of sent.
    resend_api_key: SecretStr | None = None
    contact_to_email: str | None = None
    # Must be on a domain verified in Resend; onboarding@resend.dev only delivers to you.
    email_from: str = "Oluwatomiwa Adeloye <onboarding@resend.dev>"

    # Uploads (PRD FR-11). cloudinary://<api_key>:<api_secret>@<cloud_name>
    # Unset = files are saved to UPLOAD_DIR and served by the API at /api/v1/media.
    cloudinary_url: SecretStr | None = None
    cloudinary_folder: str = "portfolio"
    upload_dir: Path = BACKEND_DIR / "uploads"
    max_upload_bytes: int = 5 * 1024 * 1024
    # Public origin of this API, used to build absolute URLs for locally stored files.
    # Empty = site-relative URLs like /api/v1/media/abc.png (works via the Vite proxy).
    public_api_url: str = ""

    @property
    def media_path(self) -> str:
        return f"{self.api_prefix}/media"

    @property
    def use_cloudinary(self) -> bool:
        return bool(self.cloudinary_url and self.cloudinary_url.get_secret_value())

    @property
    def ip_hash_key(self) -> bytes:
        secret = self.ip_hash_secret or self.jwt_secret
        return secret.get_secret_value().encode()

    @field_validator("database_url")
    @classmethod
    def _psycopg_driver(cls, value: str) -> str:
        """Hosts (Neon, Supabase, Render) hand out postgres:// or postgresql:// URLs; SQLAlchemy
        needs the driver named, and this project ships psycopg 3."""
        return re.sub(r"^postgres(?:ql)?://", "postgresql+psycopg://", value.strip())

    @field_validator("frontend_origins")
    @classmethod
    def _no_wildcard_origin(cls, value: str) -> str:
        if "*" in value:
            raise ValueError("FRONTEND_ORIGINS must list exact origins; '*' is not allowed")
        return value

    @model_validator(mode="after")
    def _strong_secret_in_production(self) -> Self:
        if self.environment == "production":
            secret = self.jwt_secret.get_secret_value()
            if secret == DEFAULT_JWT_SECRET or len(secret) < 32:
                raise ValueError(
                    "Set JWT_SECRET to a random string of 32+ characters in production"
                )
        return self

    def production_warnings(self) -> list[str]:
        """Settings a production deployment almost certainly needs (logged at startup)."""
        if self.environment != "production":
            return []
        checks = [
            (self.database_url.startswith("sqlite"), "DATABASE_URL is SQLite: use PostgreSQL"),
            (not self.use_cloudinary, "CLOUDINARY_URL unset: uploads go to the container disk"),
            (not self.resend_api_key, "RESEND_API_KEY unset: contact emails are only logged"),
            (not self.contact_to_email, "CONTACT_TO_EMAIL unset: nobody is notified"),
            (not self.turnstile_secret, "TURNSTILE_SECRET unset: no spam check on /contact"),
            (not self.ip_hash_secret, "IP_HASH_SECRET unset: falls back to JWT_SECRET"),
            (
                any(o.startswith("http://") for o in self.frontend_origin_list),
                "FRONTEND_ORIGINS has an http:// origin",
            ),
        ]
        return [message for failed, message in checks if failed]

    @property
    def frontend_origin_list(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.frontend_origins.split(",") if o.strip()]

    @property
    def auth_cookie_path(self) -> str:
        """The refresh cookie is only sent to the auth endpoints."""
        return f"{self.api_prefix}/auth"


@lru_cache
def get_settings() -> Settings:
    return Settings()
