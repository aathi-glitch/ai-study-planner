from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy import select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..deps import clean_update, get_current_user, get_db, owned_or_404

router = APIRouter(prefix="/api/subjects", tags=["subjects & topics"])


@router.get("", response_model=list[schemas.SubjectOut])
def list_subjects(user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    return db.scalars(select(models.Subject).where(models.Subject.user_id == user.id).order_by(models.Subject.name)).all()


@router.post("", response_model=schemas.SubjectOut, status_code=201)
def create_subject(data: schemas.SubjectCreate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    subject = models.Subject(user_id=user.id, **data.model_dump())
    db.add(subject)
    db.commit()
    db.refresh(subject)
    return subject


@router.patch("/{subject_id}", response_model=schemas.SubjectOut)
def update_subject(subject_id: int, data: schemas.SubjectUpdate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    subject = owned_or_404(db, models.Subject, subject_id, user)
    for k, v in clean_update(data).items():
        setattr(subject, k, v)
    db.commit()
    db.refresh(subject)
    return subject


@router.delete("/{subject_id}", status_code=204)
def delete_subject(subject_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    db.delete(owned_or_404(db, models.Subject, subject_id, user))
    db.commit()


@router.post("/{subject_id}/topics", response_model=schemas.TopicOut, status_code=201)
def add_topic(subject_id: int, data: schemas.TopicCreate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    owned_or_404(db, models.Subject, subject_id, user)
    topic = models.Topic(subject_id=subject_id, name=data.name)
    db.add(topic)
    db.commit()
    db.refresh(topic)
    return topic


@router.patch("/{subject_id}/topics/{topic_id}", response_model=schemas.TopicOut)
def rename_topic(subject_id: int, topic_id: int, data: schemas.TopicUpdate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    owned_or_404(db, models.Subject, subject_id, user)
    topic = db.get(models.Topic, topic_id)
    if not topic or topic.subject_id != subject_id:
        raise HTTPException(404, "Topic not found")
    topic.name = data.name
    db.commit()
    db.refresh(topic)
    return topic


@router.delete("/{subject_id}/topics/{topic_id}", status_code=204)
def delete_topic(subject_id: int, topic_id: int, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    owned_or_404(db, models.Subject, subject_id, user)
    topic = db.get(models.Topic, topic_id)
    if not topic or topic.subject_id != subject_id:
        raise HTTPException(404, "Topic not found")
    db.delete(topic)
    db.commit()
