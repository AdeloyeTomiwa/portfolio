from datetime import datetime
from typing import Annotated

from pydantic import AfterValidator, BaseModel, ConfigDict, Field, HttpUrl, TypeAdapter

_http_url = TypeAdapter(HttpUrl)


def _check_url(value: str) -> str:
    """Accept an absolute http(s) URL or a site-relative path like /media/cv.pdf."""
    if value.startswith("/") and not value.startswith("//"):
        return value
    _http_url.validate_python(value)
    return value


UrlStr = Annotated[str, Field(max_length=500), AfterValidator(_check_url)]
ShortStr = Annotated[str, Field(min_length=1, max_length=120)]


class ORMModel(BaseModel):
    model_config = ConfigDict(from_attributes=True)


class ReadMeta(ORMModel):
    """Fields every *Read schema returns."""

    id: int
    created_at: datetime
    updated_at: datetime


class OrderedFields(BaseModel):
    order: int = 0
    visible: bool = True
