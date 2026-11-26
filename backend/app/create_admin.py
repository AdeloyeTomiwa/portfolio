"""Create the owner's admin account (or reset its password) from env vars.

    ADMIN_EMAIL=you@example.com ADMIN_PASSWORD='a long passphrase' python -m app.create_admin

Both can also live in backend/.env. Re-running with the same email resets the password and
logs out every session. A second admin with a different email is refused (owner-only).
"""

import sys

from pydantic import ValidationError

from app.core.config import get_settings
from app.core.database import SessionLocal
from app.schemas.admin import AdminUserCreate
from app.services.auth import AdminExistsError, create_or_update_admin


def main() -> int:
    settings = get_settings()
    if not settings.admin_email or settings.admin_password is None:
        print("Set ADMIN_EMAIL and ADMIN_PASSWORD (env vars or backend/.env).", file=sys.stderr)
        return 2

    try:
        creds = AdminUserCreate(
            email=settings.admin_email, password=settings.admin_password.get_secret_value()
        )
    except ValidationError as exc:
        problems = "; ".join(f"{'.'.join(map(str, e['loc']))}: {e['msg']}" for e in exc.errors())
        print(f"Invalid admin credentials: {problems}", file=sys.stderr)
        return 2

    with SessionLocal() as db:
        try:
            admin, created = create_or_update_admin(db, creds.email, creds.password)
        except AdminExistsError as exc:
            print(str(exc), file=sys.stderr)
            return 1

    action = "Created" if created else "Updated password for"
    print(f"{action} admin {admin.email}.")
    return 0


if __name__ == "__main__":
    sys.exit(main())
