from typing import BinaryIO

from sqlalchemy import update
from sqlalchemy.orm import Session

from app.models import Profile
from app.services.content import get_profile
from app.services.errors import FileTooLargeError, InvalidDataError, NotFoundError
from app.services.storage import FileKind, FileStorage, StoredFile, detect_upload_type


def read_limited(stream: BinaryIO, max_bytes: int) -> bytes:
    """Read at most max_bytes; one byte more means the file is too large."""
    data = stream.read(max_bytes + 1)
    if len(data) > max_bytes:
        raise FileTooLargeError(f"File is larger than {max_bytes // (1024 * 1024)} MB")
    return data


def store_upload(
    storage: FileStorage, filename: str | None, stream: BinaryIO, max_bytes: int
) -> StoredFile:
    data = read_limited(stream, max_bytes)
    file_type = detect_upload_type(filename, data)
    return storage.save(data, file_type)


def set_profile_cv(db: Session, stored: StoredFile) -> None:
    """Make this upload the CV served by GET /cv."""
    if stored.file_type.kind is not FileKind.PDF:
        raise InvalidDataError("Only a PDF can be set as the CV")
    profile = get_profile(db)
    if profile is None:
        raise NotFoundError("Create the profile before setting a CV")
    profile.cv_url = stored.url
    db.commit()


def record_cv_download(db: Session) -> str | None:
    """Return the CV URL and count the download, or None if no CV is set."""
    profile = get_profile(db)
    if profile is None or not profile.cv_url:
        return None
    # Atomic increment, so concurrent downloads are never lost.
    db.execute(
        update(Profile)
        .where(Profile.id == profile.id)
        .values(cv_downloads=Profile.cv_downloads + 1)
    )
    db.commit()
    return profile.cv_url
