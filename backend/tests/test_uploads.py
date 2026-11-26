import hashlib
import logging
from collections.abc import Iterator
from pathlib import Path
from typing import Any

import httpx
import pytest
from fastapi.testclient import TestClient
from sqlalchemy import select
from sqlalchemy.orm import Session

from app.core.config import get_settings
from app.main import app
from app.models import Profile
from app.seed import seed_cv
from app.services.errors import StorageError
from app.services.storage import (
    PDF,
    PNG,
    CloudinaryCredentials,
    CloudinaryStorage,
    FileType,
    LocalStorage,
    StoredFile,
    get_storage,
    sniff_type,
)

UPLOAD = "/api/v1/admin/uploads"
MB = 1024 * 1024

PNG_BYTES = b"\x89PNG\r\n\x1a\n" + b"\x00" * 64
JPEG_BYTES = b"\xff\xd8\xff\xe0" + b"\x00" * 64
WEBP_BYTES = b"RIFF" + (64).to_bytes(4, "little") + b"WEBPVP8 " + b"\x00" * 56
AVIF_BYTES = (24).to_bytes(4, "big") + b"ftypavif" + b"\x00" * 4 + b"mif1miaf" + b"\x00" * 32
PDF_BYTES = b"%PDF-1.7\n%\xe2\xe3\xcf\xd3\n1 0 obj\n<<>>\nendobj\n%%EOF\n"


def _upload(
    client: TestClient,
    headers: dict[str, str],
    name: str,
    data: bytes,
    mime: str = "application/octet-stream",
    **form: str,
) -> httpx.Response:
    return client.post(UPLOAD, files={"file": (name, data, mime)}, data=form, headers=headers)


# --- Accepted files -----------------------------------------------------------------------


@pytest.mark.parametrize(
    ("name", "data", "mime", "kind"),
    [
        ("photo.png", PNG_BYTES, "image/png", "image"),
        ("photo.JPG", JPEG_BYTES, "image/jpeg", "image"),
        ("photo.jpeg", JPEG_BYTES, "image/jpeg", "image"),
        ("photo.webp", WEBP_BYTES, "image/webp", "image"),
        ("photo.avif", AVIF_BYTES, "image/avif", "image"),
        ("cv.pdf", PDF_BYTES, "application/pdf", "pdf"),
    ],
)
def test_allowed_types_are_stored_and_served(
    client: TestClient,
    auth_headers: dict[str, str],
    name: str,
    data: bytes,
    mime: str,
    kind: str,
) -> None:
    res = _upload(client, auth_headers, name, data)

    assert res.status_code == 201, res.text
    body = res.json()
    assert body["content_type"] == mime
    assert body["kind"] == kind
    assert body["size"] == len(data)
    assert body["url"].startswith("/api/v1/media/")
    assert name.split(".")[0] not in body["url"]  # random name, never the client's

    served = client.get(body["url"])
    assert served.status_code == 200
    assert served.content == data


def test_avif_detected_from_compatible_brand() -> None:
    mif1_major = (28).to_bytes(4, "big") + b"ftypmif1" + b"\x00" * 4 + b"miafavifMA1B"
    assert sniff_type(mif1_major + b"\x00" * 8) is not None
    heic = (24).to_bytes(4, "big") + b"ftypheic" + b"\x00" * 4 + b"mif1heic" + b"\x00" * 8
    assert sniff_type(heic) is None


# --- Rejected types -----------------------------------------------------------------------


@pytest.mark.parametrize(
    ("name", "data"),
    [
        pytest.param("anim.gif", b"GIF89a" + b"\x00" * 32, id="gif"),
        pytest.param("notes.txt", b"just some text here", id="text"),
        pytest.param("logo.svg", b'<svg xmlns="http://www.w3.org/2000/svg"/>', id="svg"),
        pytest.param("photo.png", b"MZ\x90\x00" + b"\x00" * 60, id="exe renamed .png"),
        pytest.param("cv.pdf", PNG_BYTES, id="png renamed .pdf"),
        pytest.param("photo.png", JPEG_BYTES, id="jpeg renamed .png"),
        pytest.param("photo.heic", b"\x00\x00\x00\x18ftypheic" + b"\x00" * 16, id="heic"),
        pytest.param("noextension", PNG_BYTES, id="no extension"),
        pytest.param("empty.png", b"", id="empty"),
    ],
)
def test_wrong_type_is_rejected_with_415(
    client: TestClient, auth_headers: dict[str, str], name: str, data: bytes
) -> None:
    res = _upload(client, auth_headers, name, data, mime="image/png")  # client mime is ignored
    assert res.status_code == 415, res.text


def test_rejected_file_is_not_written(client: TestClient, auth_headers: dict[str, str]) -> None:
    before = set(get_settings().upload_dir.glob("*"))
    _upload(client, auth_headers, "photo.png", b"MZ" + b"\x00" * 60)
    assert set(get_settings().upload_dir.glob("*")) == before


# --- Size limit ---------------------------------------------------------------------------


def test_file_over_5mb_is_rejected_with_413(
    client: TestClient, auth_headers: dict[str, str]
) -> None:
    too_big = PNG_BYTES + b"\x00" * (5 * MB - len(PNG_BYTES) + 1)
    res = _upload(client, auth_headers, "big.png", too_big)
    assert res.status_code == 413
    assert "5 MB" in res.json()["detail"]


def test_file_of_exactly_5mb_is_accepted(client: TestClient, auth_headers: dict[str, str]) -> None:
    exactly = PNG_BYTES + b"\x00" * (5 * MB - len(PNG_BYTES))
    assert _upload(client, auth_headers, "max.png", exactly).status_code == 201


# --- Auth, CV flag, storage failure --------------------------------------------------------


def test_upload_requires_admin(client: TestClient) -> None:
    res = client.post(UPLOAD, files={"file": ("a.png", PNG_BYTES, "image/png")})
    assert res.status_code == 401


def test_set_as_cv_updates_profile(
    client: TestClient, seeded: Session, auth_headers: dict[str, str]
) -> None:
    res = _upload(client, auth_headers, "cv.pdf", PDF_BYTES, set_as_cv="true")
    assert res.status_code == 201
    assert res.json()["set_as_cv"] is True
    profile = seeded.scalars(select(Profile)).one()
    seeded.refresh(profile)
    assert profile.cv_url == res.json()["url"]


def test_set_as_cv_rejects_images(
    client: TestClient, seeded: Session, auth_headers: dict[str, str]
) -> None:
    res = _upload(client, auth_headers, "photo.png", PNG_BYTES, set_as_cv="true")
    assert res.status_code == 422


def test_set_as_cv_without_profile_is_404(client: TestClient, auth_headers: dict[str, str]) -> None:
    assert _upload(client, auth_headers, "cv.pdf", PDF_BYTES, set_as_cv="true").status_code == 404


class FailingStorage:
    def save(self, data: bytes, file_type: FileType) -> StoredFile:
        raise StorageError("Cloudinary upload failed: 500")


@pytest.fixture
def failing_storage() -> Iterator[None]:
    app.dependency_overrides[get_storage] = FailingStorage
    yield
    app.dependency_overrides.pop(get_storage, None)


def test_storage_failure_is_502(
    client: TestClient, auth_headers: dict[str, str], failing_storage: None
) -> None:
    assert _upload(client, auth_headers, "photo.png", PNG_BYTES).status_code == 502


# --- CV download --------------------------------------------------------------------------


def test_cv_redirects_and_counts_downloads(
    client: TestClient, seeded: Session, auth_headers: dict[str, str]
) -> None:
    profile = seeded.scalars(select(Profile)).one()
    profile.cv_url = "https://res.cloudinary.com/demo/raw/upload/portfolio/cv.pdf"
    seeded.commit()

    for _ in range(3):
        res = client.get("/api/v1/cv", follow_redirects=False)
        assert res.status_code == 302
        assert res.headers["location"] == profile.cv_url
        assert res.headers["cache-control"] == "no-store"

    seeded.refresh(profile)
    assert profile.cv_downloads == 3
    admin_view = client.get("/api/v1/admin/profile", headers=auth_headers).json()
    assert admin_view["cv_downloads"] == 3
    assert "cv_downloads" not in client.get("/api/v1/profile").json()


def test_cv_follows_to_locally_uploaded_pdf(
    client: TestClient, seeded: Session, auth_headers: dict[str, str]
) -> None:
    _upload(client, auth_headers, "cv.pdf", PDF_BYTES, set_as_cv="true")
    res = client.get("/api/v1/cv")  # follows the redirect
    assert res.status_code == 200
    assert res.content == PDF_BYTES


def test_cv_404_without_profile_or_cv(client: TestClient, db: Session) -> None:
    assert client.get("/api/v1/cv", follow_redirects=False).status_code == 404
    db.add(
        Profile(
            name="A",
            title="B",
            headline="C",
            about="D",
            location="E",
            email="a@example.com",
        )
    )
    db.commit()
    assert client.get("/api/v1/cv", follow_redirects=False).status_code == 404


# --- Seeding the CV -----------------------------------------------------------------------


def test_seed_cv_uploads_once(seeded: Session, tmp_dir: Path) -> None:
    cv = tmp_dir / "CV.pdf"
    cv.write_bytes(PDF_BYTES)

    url = seed_cv(seeded, cv)
    assert url is not None
    assert url.endswith(".pdf")
    assert seeded.scalars(select(Profile)).one().cv_url == url
    assert (get_settings().upload_dir / url.rsplit("/", 1)[1]).read_bytes() == PDF_BYTES

    assert seed_cv(seeded, cv) is None  # already set: idempotent


def test_seed_cv_skips_missing_file(
    seeded: Session, tmp_dir: Path, caplog: pytest.LogCaptureFixture
) -> None:
    with caplog.at_level(logging.WARNING, logger="seed"):
        assert seed_cv(seeded, tmp_dir / "missing.pdf") is None
    assert "No CV at" in caplog.text


def test_seed_cv_refuses_a_non_pdf(
    seeded: Session, tmp_dir: Path, caplog: pytest.LogCaptureFixture
) -> None:
    fake = tmp_dir / "CV.pdf"
    fake.write_bytes(PNG_BYTES)
    with caplog.at_level(logging.ERROR, logger="seed"):
        assert seed_cv(seeded, fake) is None
    assert seeded.scalars(select(Profile)).one().cv_url is None


# --- Storage backends ---------------------------------------------------------------------


def test_local_storage_uses_public_api_url(tmp_dir: Path) -> None:
    stored = LocalStorage(tmp_dir, "https://api.example.com/api/v1/media/").save(PNG_BYTES, PNG)
    assert stored.url.startswith("https://api.example.com/api/v1/media/")
    assert stored.url.endswith(".png")


def test_cloudinary_url_parsing() -> None:
    creds = CloudinaryCredentials.from_url("cloudinary://123:s%40cret@my-cloud")
    assert creds == CloudinaryCredentials("my-cloud", "123", "s@cret")
    for bad in ("https://123:abc@cloud", "cloudinary://@cloud", "cloudinary://123:abc@"):
        with pytest.raises(ValueError, match="CLOUDINARY_URL"):
            CloudinaryCredentials.from_url(bad)


def _cloudinary(handler: Any) -> CloudinaryStorage:
    client = httpx.Client(transport=httpx.MockTransport(handler))
    return CloudinaryStorage(CloudinaryCredentials("demo", "key", "secret"), "portfolio", client)


def _form_fields(request: httpx.Request) -> dict[str, str]:
    """Pull simple form fields out of a multipart body."""
    fields: dict[str, str] = {}
    for part in request.content.split(b"--")[1:]:
        if b'name="' not in part or b"filename=" in part:
            continue
        header, _, value = part.partition(b"\r\n\r\n")
        name = header.split(b'name="', 1)[1].split(b'"', 1)[0].decode()
        fields[name] = value.rstrip(b"\r\n").decode()
    return fields


def test_cloudinary_image_upload_is_signed_and_auto_optimised() -> None:
    seen: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(
            200,
            json={"secure_url": "https://res.cloudinary.com/demo/image/upload/v1/portfolio/x.png"},
        )

    stored = _cloudinary(handler).save(PNG_BYTES, PNG)

    assert stored.url == (
        "https://res.cloudinary.com/demo/image/upload/f_auto,q_auto/v1/portfolio/x.png"
    )
    (req,) = seen
    assert str(req.url) == "https://api.cloudinary.com/v1_1/demo/image/upload"
    fields = _form_fields(req)
    signed = {k: fields[k] for k in ("folder", "public_id", "timestamp")}
    to_sign = "&".join(f"{k}={signed[k]}" for k in sorted(signed)) + "secret"
    assert fields["signature"] == hashlib.sha1(to_sign.encode()).hexdigest()  # noqa: S324
    assert fields["api_key"] == "key"
    assert fields["folder"] == "portfolio"
    assert "secret" not in req.content.decode(errors="ignore").replace(fields["signature"], "")


def test_cloudinary_pdf_goes_to_raw_without_transformations() -> None:
    seen: list[httpx.Request] = []

    def handler(request: httpx.Request) -> httpx.Response:
        seen.append(request)
        return httpx.Response(
            200, json={"secure_url": "https://res.cloudinary.com/demo/raw/upload/v1/p/cv.pdf"}
        )

    stored = _cloudinary(handler).save(PDF_BYTES, PDF)
    assert stored.url == "https://res.cloudinary.com/demo/raw/upload/v1/p/cv.pdf"
    assert str(seen[0].url).endswith("/demo/raw/upload")
    assert _form_fields(seen[0])["public_id"].endswith(".pdf")


@pytest.mark.parametrize(
    "response", [httpx.Response(401, json={"error": "bad key"}), httpx.Response(200, json={})]
)
def test_cloudinary_errors_become_storage_error(response: httpx.Response) -> None:
    with pytest.raises(StorageError):
        _cloudinary(lambda _: response).save(PNG_BYTES, PNG)


def test_get_storage_picks_backend_from_env(monkeypatch: pytest.MonkeyPatch) -> None:
    get_settings.cache_clear()
    assert isinstance(get_storage(), LocalStorage)
    monkeypatch.setenv("CLOUDINARY_URL", "cloudinary://k:s@demo")
    get_settings.cache_clear()
    try:
        assert isinstance(get_storage(), CloudinaryStorage)
    finally:
        get_settings.cache_clear()
