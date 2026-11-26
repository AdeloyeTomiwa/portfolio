from pydantic import BaseModel

from app.services.storage import FileKind


class UploadResponse(BaseModel):
    url: str  # images on Cloudinary come back with f_auto,q_auto
    content_type: str
    kind: FileKind
    size: int
    set_as_cv: bool = False
