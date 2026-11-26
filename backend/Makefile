# Backend tasks. On Windows without make, run the commands after each target directly
# (activate .venv first), e.g. `python -m app.seed` or `portfolio-seed`.
.PHONY: install dev migrate migration seed seed-update create-admin test lint format

install:
	pip install -e ".[dev]"

dev:
	uvicorn app.main:app --reload

migrate:
	alembic upgrade head

# usage: make migration m="add foo to bar"
migration:
	alembic revision --autogenerate -m "$(m)"

seed: migrate
	python -m app.seed

seed-update: migrate
	python -m app.seed --update

# needs ADMIN_EMAIL and ADMIN_PASSWORD (env or .env)
create-admin: migrate
	python -m app.create_admin

test:
	pytest

lint:
	ruff check .
	ruff format --check .

format:
	ruff check . --fix
	ruff format .
