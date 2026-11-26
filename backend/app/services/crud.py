"""Generic create / read / update / delete / reorder for admin-editable tables."""

from collections.abc import Sequence
from typing import Any

from sqlalchemy import inspect, select
from sqlalchemy.exc import IntegrityError
from sqlalchemy.orm import Session

from app.models.base import Base
from app.services.errors import ConflictError, InvalidDataError, NotFoundError


def list_all[M: Base](db: Session, model: type[M]) -> Sequence[M]:
    """Every row, hidden ones included, in display order."""
    order_col = getattr(model, "order", None)
    order_by = [order_col, model.id] if order_col is not None else [model.id]  # type: ignore[attr-defined]
    return db.scalars(select(model).order_by(*order_by)).all()


def get_or_404[M: Base](db: Session, model: type[M], item_id: int) -> M:
    obj = db.get(model, item_id)
    if obj is None:
        raise NotFoundError(f"{model.__name__} {item_id} not found")
    return obj


def create[M: Base](db: Session, model: type[M], data: dict[str, Any]) -> M:
    obj = model(**data)
    _check_dates(obj)
    db.add(obj)
    _commit(db, model)
    db.refresh(obj)
    return obj


def update[M: Base](db: Session, obj: M, data: dict[str, Any]) -> M:
    """Partial update: only keys present in `data` are changed."""
    columns = inspect(type(obj)).columns
    for name, value in data.items():
        if value is None and not columns[name].nullable:
            raise InvalidDataError(f"{name} cannot be null")
        setattr(obj, name, value)
    _check_dates(obj)
    _commit(db, type(obj))
    db.refresh(obj)
    return obj


def delete(db: Session, obj: Base) -> None:
    db.delete(obj)
    db.commit()


def reorder[M: Base](db: Session, model: type[M], ids: list[int]) -> Sequence[M]:
    """Set `order` from the position of each id. `ids` must be exactly every row's id."""
    rows = {row.id: row for row in db.scalars(select(model))}  # type: ignore[attr-defined]
    if set(ids) != set(rows):
        missing = sorted(set(rows) - set(ids))
        unknown = sorted(set(ids) - set(rows))
        raise InvalidDataError(
            f"ids must list every {model.__name__} exactly once "
            f"(missing: {missing}, unknown: {unknown})"
        )
    for position, item_id in enumerate(ids):
        rows[item_id].order = position  # type: ignore[attr-defined]
    db.commit()
    return list_all(db, model)


def _check_dates(obj: Base) -> None:
    start = getattr(obj, "start_date", None)
    end = getattr(obj, "end_date", None)
    if start and end and end < start:
        raise InvalidDataError("end_date must be on or after start_date")


def _commit(db: Session, model: type[Base]) -> None:
    try:
        db.commit()
    except IntegrityError as exc:
        db.rollback()
        raise ConflictError(f"A {model.__name__} with these unique values already exists") from exc
