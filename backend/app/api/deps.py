from typing import Annotated

from fastapi import Depends, Response
from sqlalchemy.orm import Session

from app.core.database import get_db

DbSession = Annotated[Session, Depends(get_db)]

PUBLIC_CACHE_CONTROL = "public, max-age=300"


def public_cache(response: Response) -> None:
    """Let browsers and CDNs cache public content for 5 minutes.

    Error responses (e.g. 404) are built separately and do not get this header.
    """
    response.headers["Cache-Control"] = PUBLIC_CACHE_CONTROL
