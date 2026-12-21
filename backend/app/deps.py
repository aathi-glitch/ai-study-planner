from fastapi import Depends, HTTPException, status
from fastapi.security import OAuth2PasswordBearer
from sqlalchemy.orm import Session

from . import models
from .database import SessionLocal
from .security import decode_token

oauth2_scheme = OAuth2PasswordBearer(tokenUrl="/api/auth/login")


def get_db():
    db = SessionLocal()
    try:
        yield db
    finally:
        db.close()


def get_current_user(token: str = Depends(oauth2_scheme), db: Session = Depends(get_db)) -> models.User:
    user_id = decode_token(token)
    user = db.get(models.User, user_id) if user_id else None
    if not user:
        raise HTTPException(status.HTTP_401_UNAUTHORIZED, "Invalid or expired token",
                            headers={"WWW-Authenticate": "Bearer"})
    return user


def require_admin(user: models.User = Depends(get_current_user)) -> models.User:
    if not user.is_admin:
        raise HTTPException(status.HTTP_403_FORBIDDEN, "Staff only")
    return user


def clean_update(data, nullable: tuple = ()) -> dict:
    """Fields the client sent, minus explicit nulls for columns that cannot be null (avoids 500 errors)."""
    return {k: v for k, v in data.model_dump(exclude_unset=True).items() if v is not None or k in nullable}


def owned_or_404(db: Session, model, obj_id: int, user: models.User):
    """Fetch a row that belongs to the current user, else 404 (never leak other users' data)."""
    obj = db.get(model, obj_id)
    if not obj or getattr(obj, "user_id", None) != user.id:
        raise HTTPException(status.HTTP_404_NOT_FOUND, f"{model.__name__} not found")
    return obj


def check_subject(db: Session, subject_id: int | None, user: models.User):
    if subject_id is not None:
        owned_or_404(db, models.Subject, subject_id, user)


def check_topic(db: Session, topic_id: int | None, subject_id: int, user: models.User):
    if topic_id is not None:
        topic = db.get(models.Topic, topic_id)
        if not topic or topic.subject_id != subject_id:
            raise HTTPException(status.HTTP_404_NOT_FOUND, "Topic not found in this subject")
