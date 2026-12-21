from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..deps import get_current_user, get_db

router = APIRouter(prefix="/api/progress", tags=["progress"])


def _pct(done: int, total: int) -> float:
    return round(100 * done / total, 1) if total else 0.0


@router.get("", response_model=schemas.ProgressOut)
def progress(user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    subjects = db.scalars(select(models.Subject).where(models.Subject.user_id == user.id).order_by(models.Subject.name)).all()
    sessions = db.scalars(select(models.StudySession).where(models.StudySession.user_id == user.id)).all()
    tasks = db.scalars(select(models.Task).where(models.Task.user_id == user.id)).all()

    by_subject = []
    for sub in subjects:
        mine = [s for s in sessions if s.subject_id == sub.id]
        done = [s for s in mine if s.status == "completed"]
        by_subject.append(schemas.SubjectProgress(
            subject_id=sub.id, subject_name=sub.name, total_sessions=len(mine),
            completed_sessions=len(done), completed_minutes=sum(s.duration_minutes for s in done),
            percent_complete=_pct(len(done), len(mine))))

    done_sessions = sum(1 for s in sessions if s.status == "completed")
    return schemas.ProgressOut(
        total_sessions=len(sessions), completed_sessions=done_sessions,
        percent_complete=_pct(done_sessions, len(sessions)),
        total_tasks=len(tasks), completed_tasks=sum(1 for t in tasks if t.status == "completed"),
        by_subject=by_subject)
