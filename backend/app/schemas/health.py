from typing import Literal

from pydantic import BaseModel


class HealthResponse(BaseModel):
    status: Literal["ok", "degraded"]
    version: str
    commit: str
    database: Literal["ok", "error"]


class LiveResponse(BaseModel):
    status: Literal["ok"]
    commit: str
