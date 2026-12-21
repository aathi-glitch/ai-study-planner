from fastapi import APIRouter, Depends
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..deps import check_subject, clean_update, get_current_user, get_db, owned_or_404

router = APIRouter(prefix="/api/exams", tags=["exams & revision"])


@router.get("", response_model=list[schemas.ExamOut])
def list_exams(user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(models.Exam).where(models.Exam.user_id == user.id).order_by(models.Exam.exam_date)).all()


@router.post("", response_model=schemas.ExamOut, status_code=201)
def create_exam(data: schemas.ExamCreate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    check_subject(db, data.subject_id, user)
    e = models.Exam(user_id=user.id, **data.model_dump())
    db.add(e)
    db.commit()
    db.refresh(e)
    return e


@router.patch("/{exam_id}", response_model=schemas.ExamOut)
def update_exam(exam_id: int, data: schemas.ExamUpdate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    e = owned_or_404(db, models.Exam, exam_id, user)
    changes = clean_update(data, nullable=("subject_id",))
    check_subject(db, changes.get("subject_id"), user)
    for k, v in changes.items():
        setattr(e, k, v)
    db.commit()
    db.refresh(e)
    return e


@router.delete("/{exam_id}", status_code=204)
def delete_exam(exam_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(owned_or_404(db, models.Exam, exam_id, user))
    db.commit()
