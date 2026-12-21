from datetime import date

from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..deps import check_subject, check_topic, clean_update, get_current_user, get_db, owned_or_404

router = APIRouter(prefix="/api/sessions", tags=["timetable sessions"])


@router.get("", response_model=list[schemas.SessionOut])
def list_sessions(date_from: date | None = None, date_to: date | None = None,
                  user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    q = select(models.StudySession).where(models.StudySession.user_id == user.id)
    if date_from:
        q = q.where(models.StudySession.session_date >= date_from)
    if date_to:
        q = q.where(models.StudySession.session_date <= date_to)
    return db.scalars(q.order_by(models.StudySession.session_date, models.StudySession.start_time)).all()


@router.post("", response_model=schemas.SessionOut, status_code=201)
def create_session(data: schemas.SessionCreate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    check_subject(db, data.subject_id, user)
    check_topic(db, data.topic_id, data.subject_id, user)
    s = models.StudySession(user_id=user.id, **data.model_dump())
    db.add(s)
    db.commit()
    db.refresh(s)
    return s


@router.patch("/{session_id}", response_model=schemas.SessionOut)
def update_session(session_id: int, data: schemas.SessionUpdate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    s = owned_or_404(db, models.StudySession, session_id, user)
    changes = clean_update(data, nullable=("topic_id",))
    if "subject_id" in changes and changes["subject_id"] != s.subject_id and "topic_id" not in changes:
        changes["topic_id"] = None  # the old topic belonged to the old subject
    subject_id = changes.get("subject_id", s.subject_id)
    check_subject(db, subject_id, user)
    check_topic(db, changes.get("topic_id", s.topic_id), subject_id, user)
    for k, v in changes.items():
        setattr(s, k, v)
    db.commit()
    db.refresh(s)
    return s


@router.delete("/{session_id}", status_code=204)
def delete_session(session_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(owned_or_404(db, models.StudySession, session_id, user))
    db.commit()
