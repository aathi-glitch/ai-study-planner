from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..deps import check_subject, clean_update, get_current_user, get_db, owned_or_404

router = APIRouter(prefix="/api/tasks", tags=["tasks"])


@router.get("", response_model=list[schemas.TaskOut])
def list_tasks(status: schemas.Status | None = None, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = select(models.Task).where(models.Task.user_id == user.id)
    if status:
        q = q.where(models.Task.status == status)
    return db.scalars(q.order_by(models.Task.due_date.is_(None), models.Task.due_date, models.Task.id)).all()


@router.post("", response_model=schemas.TaskOut, status_code=201)
def create_task(data: schemas.TaskCreate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    check_subject(db, data.subject_id, user)
    t = models.Task(user_id=user.id, **data.model_dump())
    db.add(t)
    db.commit()
    db.refresh(t)
    return t


@router.patch("/{task_id}", response_model=schemas.TaskOut)
def update_task(task_id: int, data: schemas.TaskUpdate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    t = owned_or_404(db, models.Task, task_id, user)
    changes = clean_update(data, nullable=("subject_id", "due_date"))
    check_subject(db, changes.get("subject_id"), user)
    for k, v in changes.items():
        setattr(t, k, v)
    db.commit()
    db.refresh(t)
    return t


@router.delete("/{task_id}", status_code=204)
def delete_task(task_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(owned_or_404(db, models.Task, task_id, user))
    db.commit()
