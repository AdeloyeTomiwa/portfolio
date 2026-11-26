"""File type detection and storage (PRD FR-11): Cloudinary in production, local disk in dev."""

import hashlib
import time
import uuid
from dataclasses import dataclass
from enum import StrEnum
from pathlib import Path
from typing import Protocol
from urllib.parse import unquote, urlparse

import httpx

from app.core.config import get_settings
from app.services.errors import StorageError, UnsupportedFileError


class FileKind(StrEnum):
    IMAGE = "image"
    PDF = "pdf"


@dataclass(frozen=True)
class FileType:
    mime: str
    extension: str
    kind: FileKind


JPEG = FileType("image/jpeg", "jpg", FileKind.IMAGE)
PNG = FileType("image/png", "png", FileKind.IMAGE)
WEBP = FileType("image/webp", "webp", FileKind.IMAGE)
AVIF = FileType("image/avif", "avif", FileKind.IMAGE)
PDF = FileType("application/pdf", "pdf", FileKind.PDF)

# Filename extensions accepted, mapped to the type the bytes must actually be.
ALLOWED_EXTENSIONS: dict[str, FileType] = {
    "jpg": JPEG,
    "jpeg": JPEG,
    "png": PNG,
    "webp": WEBP,
    "avif": AVIF,
    "pdf": PDF,
}


def sniff_type(data: bytes) -> FileType | None:
    """Detect the real type from magic bytes. Returns None for anything not allowed."""
    if data.startswith(b"\xff\xd8\xff"):
        return JPEG
    if data.startswith(b"\x89PNG\r\n\x1a\n"):
        return PNG
    if len(data) >= 12 and data[:4] == b"RIFF" and data[8:12] == b"WEBP":
        return WEBP
    if len(data) >= 12 and data[4:8] == b"ftyp":
        # ISO-BMFF: major brand at 8..12, compatible brands follow in the ftyp box.
        box_size = int.from_bytes(data[:4], "big")
        brands = data[8 : max(16, min(box_size, 64))]
        if any(brands[i : i + 4] in (b"avif", b"avis") for i in range(0, len(brands) - 3, 4)):
            return AVIF
        return None
    if data.startswith(b"%PDF-"):
        return PDF
    return None


def detect_upload_type(filename: str | None, data: bytes) -> FileType:
    """Both the extension and the bytes must be an allowed type, and they must agree."""
    ext = Path(filename or "").suffix.lower().lstrip(".")
    claimed = ALLOWED_EXTENSIONS.get(ext)
    actual = sniff_type(data)
    if claimed is None or actual is None:
        raise UnsupportedFileError("Only JPG, PNG, WebP, AVIF images and PDF files are allowed")
    if claimed != actual:
        raise UnsupportedFileError(
            f"File content is {actual.extension.upper()} but the name says .{ext}"
        )
    return actual


@dataclass(frozen=True)
class StoredFile:
    url: str
    file_type: FileType
    size: int


class FileStorage(Protocol):
    def save(self, data: bytes, file_type: FileType) -> StoredFile: ...


class LocalStorage:
    """Writes to UPLOAD_DIR with a random name; the API serves it at /api/v1/media."""

    def __init__(self, directory: Path, base_url: str) -> None:
        self._dir = directory
        self._base_url = base_url.rstrip("/")

    def save(self, data: bytes, file_type: FileType) -> StoredFile:
        self._dir.mkdir(parents=True, exist_ok=True)
        name = f"{uuid.uuid4().hex}.{file_type.extension}"
        (self._dir / name).write_bytes(data)
        return StoredFile(f"{self._base_url}/{name}", file_type, len(data))


@dataclass(frozen=True)
class CloudinaryCredentials:
    cloud_name: str
    api_key: str
    api_secret: str

    @classmethod
    def from_url(cls, url: str) -> "CloudinaryCredentials":
        parsed = urlparse(url)
        if parsed.scheme != "cloudinary" or not (
            parsed.username and parsed.password and parsed.hostname
        ):
            raise ValueError("CLOUDINARY_URL must look like cloudinary://key:secret@cloud_name")
        return cls(parsed.hostname, unquote(parsed.username), unquote(parsed.password))


class CloudinaryStorage:
    """Signed uploads through Cloudinary's REST API.

    Images go to /image/upload and come back with f_auto,q_auto so Cloudinary serves
    WebP/AVIF at a sensible quality. PDFs go to /raw/upload, because many Cloudinary
    accounts block PDF delivery from the image endpoint by default.
    """

    API = "https://api.cloudinary.com/v1_1"

    def __init__(
        self, creds: CloudinaryCredentials, folder: str, client: httpx.Client | None = None
    ) -> None:
        self._creds = creds
        self._folder = folder
        self._client = client or httpx.Client(timeout=30.0)

    def sign(self, params: dict[str, str]) -> str:
        to_sign = "&".join(f"{k}={params[k]}" for k in sorted(params))
        return hashlib.sha1(  # noqa: S324 - SHA-1 is what Cloudinary's signing scheme requires
            (to_sign + self._creds.api_secret).encode()
        ).hexdigest()

    def save(self, data: bytes, file_type: FileType) -> StoredFile:
        resource = "raw" if file_type.kind is FileKind.PDF else "image"
        public_id = uuid.uuid4().hex
        if resource == "raw":
            public_id += f".{file_type.extension}"  # raw files keep their extension in the URL
        params = {
            "folder": self._folder,
            "public_id": public_id,
            "timestamp": str(int(time.time())),
        }
        form = {**params, "api_key": self._creds.api_key, "signature": self.sign(params)}
        try:
            res = self._client.post(
                f"{self.API}/{self._creds.cloud_name}/{resource}/upload",
                data=form,
                files={"file": (f"upload.{file_type.extension}", data, file_type.mime)},
            )
            res.raise_for_status()
            url = str(res.json()["secure_url"])
        except (httpx.HTTPError, KeyError, ValueError) as exc:
            raise StorageError(f"Cloudinary upload failed: {exc}") from exc

        if file_type.kind is FileKind.IMAGE:
            url = url.replace("/image/upload/", "/image/upload/f_auto,q_auto/", 1)
        return StoredFile(url, file_type, len(data))


def get_storage() -> FileStorage:
    """FastAPI dependency; tests override it."""
    settings = get_settings()
    if settings.use_cloudinary:
        assert settings.cloudinary_url is not None  # noqa: S101 - narrowed by use_cloudinary
        creds = CloudinaryCredentials.from_url(settings.cloudinary_url.get_secret_value())
        return CloudinaryStorage(creds, settings.cloudinary_folder)
    base = f"{settings.public_api_url.rstrip('/')}{settings.media_path}"
    return LocalStorage(settings.upload_dir, base)
