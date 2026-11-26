from functools import lru_cache
from typing import Literal

from pydantic import Field, field_validator
from pydantic_settings import BaseSettings, SettingsConfigDict


class Settings(BaseSettings):
    """App settings, read from environment variables (and backend/.env in dev)."""

    model_config = SettingsConfigDict(env_file=".env", env_file_encoding="utf-8", extra="ignore")

    app_name: str = "Portfolio API"
    app_version: str = "0.1.0"
    environment: Literal["development", "test", "production"] = "development"
    api_prefix: str = "/api/v1"

    # SQLite for local dev; docker-compose and production use PostgreSQL.
    database_url: str = "sqlite:///./portfolio.db"

    # FRONTEND_ORIGINS: comma-separated browser origins allowed by CORS. Nothing else is allowed.
    frontend_origins: str = "http://localhost:5180"

    # Auth (used from week 4). Must be overridden outside development.
    jwt_secret: str = Field(default="change-me-in-env", min_length=16)
    jwt_algorithm: str = "HS256"
    access_token_minutes: int = 15
    refresh_token_days: int = 7

    @field_validator("frontend_origins")
    @classmethod
    def _no_wildcard_origin(cls, value: str) -> str:
        if "*" in value:
            raise ValueError("FRONTEND_ORIGINS must list exact origins; '*' is not allowed")
        return value

    @property
    def frontend_origin_list(self) -> list[str]:
        return [o.strip().rstrip("/") for o in self.frontend_origins.split(",") if o.strip()]


@lru_cache
def get_settings() -> Settings:
    return Settings()
