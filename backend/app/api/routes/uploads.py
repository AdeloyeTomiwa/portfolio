"""Admin uploads (PRD FR-11) and the public CV download (FR-6)."""

from typing import Annotated

from fastapi import APIRouter, Depends, File, Form, HTTPException, UploadFile, status
from fastapi.responses import RedirectResponse

from app.api.deps import DbSession, get_current_admin, no_store
from app.core.config import get_settings
from app.schemas.uploads import UploadResponse
from app.services import uploads as upload_service
from app.services.storage import FileStorage, get_storage

admin_router = APIRouter(
    prefix="/admin",
    tags=["admin: uploads"],
    dependencies=[Depends(get_current_admin), Depends(no_store)],
    responses={status.HTTP_401_UNAUTHORIZED: {"description": "Missing or invalid access token"}},
)
public_router = APIRouter(tags=["public"])


@admin_router.post(
    "/uploads",
    response_model=UploadResponse,
    status_code=status.HTTP_201_CREATED,
    responses={
        status.HTTP_413_CONTENT_TOO_LARGE: {"description": "Larger than 5 MB"},
        status.HTTP_415_UNSUPPORTED_MEDIA_TYPE: {"description": "Not JPG/PNG/WebP/AVIF/PDF"},
        status.HTTP_502_BAD_GATEWAY: {"description": "Cloudinary upload failed"},
    },
)
def upload_file(
    file: Annotated[UploadFile, File(description="JPG, PNG, WebP, AVIF or PDF, max 5 MB")],
    db: DbSession,
    storage: Annotated[FileStorage, Depends(get_storage)],
    set_as_cv: Annotated[bool, Form(description="PDF only: make it the CV for GET /cv")] = False,
) -> UploadResponse:
    """Upload an image or PDF. The type is checked from the file's bytes, not just its name."""
    stored = upload_service.store_upload(
        storage, file.filename, file.file, get_settings().max_upload_bytes
    )
    if set_as_cv:
        upload_service.set_profile_cv(db, stored)
    return UploadResponse(
        url=stored.url,
        content_type=stored.file_type.mime,
        kind=stored.file_type.kind,
        size=stored.size,
        set_as_cv=set_as_cv,
    )


@public_router.get(
    "/cv",
    status_code=status.HTTP_302_FOUND,
    response_class=RedirectResponse,
    responses={status.HTTP_404_NOT_FOUND: {"description": "No CV uploaded yet"}},
)
def download_cv(db: DbSession) -> RedirectResponse:
    """Redirect to the current CV and count the download. Link "Download CV" here."""
    url = upload_service.record_cv_download(db)
    if url is None:
        raise HTTPException(status.HTTP_404_NOT_FOUND, "No CV available yet")
    # no-store: every click must reach the API to be counted.
    return RedirectResponse(url, status.HTTP_302_FOUND, headers={"Cache-Control": "no-store"})
