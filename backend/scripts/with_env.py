"""Run a command with variables from an env file, e.g. production values kept on your computer.

    python scripts/with_env.py .env.production alembic upgrade head
    python scripts/with_env.py .env.production python -m app.seed
    python scripts/with_env.py .env.production python -m app.create_admin

Values are passed as-is (unlike `source`, no shell parsing, so `&` in a URL is safe) and are
never printed. They override backend/.env for this one command.
"""

import os
import subprocess
import sys
from pathlib import Path


def read_env(path: Path) -> dict[str, str]:
    values: dict[str, str] = {}
    for raw in path.read_text(encoding="utf-8").splitlines():
        line = raw.strip()
        if not line or line.startswith("#") or "=" not in line:
            continue
        key, value = line.split("=", 1)
        value = value.split(" #", 1)[0].strip().strip("'\"")
        values[key.strip()] = value
    return values


def main() -> int:
    if len(sys.argv) < 3:
        print(__doc__, file=sys.stderr)
        return 2
    env_file, command = Path(sys.argv[1]), sys.argv[2:]
    if not env_file.is_file():
        print(f"{env_file} not found", file=sys.stderr)
        return 2
    env = {**os.environ, **read_env(env_file)}
    if command[0] == "python":
        command[0] = sys.executable  # the active virtualenv's Python
    return subprocess.call(command, env=env)  # noqa: S603 - command comes from the user's terminal


if __name__ == "__main__":
    sys.exit(main())
