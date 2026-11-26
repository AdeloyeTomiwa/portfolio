from datetime import datetime
from typing import Annotated

from pydantic import BaseModel, EmailStr, Field

from app.schemas.common import ReadMeta

# bcrypt only uses the first 72 bytes, so cap the length to avoid silent truncation.
Password = Annotated[str, Field(min_length=12, max_length=72)]


class AdminUserCreate(BaseModel):
    email: EmailStr
    password: Password


class AdminUserUpdate(BaseModel):
    email: EmailStr | None = None
    password: Password | None = None


class AdminUserRead(ReadMeta):
    """Never exposes password_hash."""

    email: EmailStr
    last_login: datetime | None
