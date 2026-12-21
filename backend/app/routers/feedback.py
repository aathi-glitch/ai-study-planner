from fastapi import APIRouter, Depends
from sqlalchemy.orm import Session

from .. import models, schemas
from ..deps import get_current_user, get_db
from ..ratelimit import feedback_by_user

router = APIRouter(prefix="/api/feedback", tags=["feedback"])


@router.post("", response_model=schemas.FeedbackOut, status_code=201)
def send_feedback(data: schemas.FeedbackCreate, user: models.User = Depends(get_current_user), db: Session = Depends(get_db)):
    key = str(user.id)
    feedback_by_user.check(key)
    feedback_by_user.record(key)
    fb = models.Feedback(user_id=user.id, rating=data.rating, comment=data.comment.strip())
    db.add(fb)
    db.commit()
    db.refresh(fb)
    return fb
