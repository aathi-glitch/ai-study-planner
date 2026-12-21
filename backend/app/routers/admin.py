from datetime import datetime, timedelta, timezone

from fastapi import APIRouter, Depends
from sqlalchemy import distinct, func, select
from sqlalchemy.orm import Session

from .. import models, schemas
from ..deps import get_db, require_admin

router = APIRouter(prefix="/api/admin", tags=["admin (staff)"])


def _pct(n: int, d: int) -> float:
    return round(100 * n / d, 1) if d else 0.0


@router.get("/metrics", response_model=schemas.MetricsOut)
def metrics(_: models.User = Depends(require_admin), db: Session = Depends(get_db)):
    """Aggregate pilot numbers only. No names, emails or study content are returned."""
    week_ago = datetime.now(timezone.utc) - timedelta(days=7)
    U, S, T, F = models.User, models.StudySession, models.Task, models.Feedback
    total = db.scalar(select(func.count(U.id))) or 0
    with_session = select(distinct(S.user_id))
    with_subject = select(distinct(models.Subject.user_id))
    n_activated = db.scalar(select(func.count()).select_from(with_session.subquery())) or 0
    n_planned = db.scalar(select(func.count(U.id)).where(U.id.in_(with_session), U.id.in_(with_subject))) or 0
    n_active = db.scalar(select(func.count(U.id)).where(U.last_login_at >= week_ago)) or 0
    tasks_total = db.scalar(select(func.count(T.id))) or 0
    tasks_done = db.scalar(select(func.count(T.id)).where(T.status == "completed")) or 0
    fb_count = db.scalar(select(func.count(F.id))) or 0
    fb_avg = db.scalar(select(func.avg(F.rating)))
    recent = db.scalars(select(F).order_by(F.created_at.desc(), F.id.desc()).limit(20)).all()
    return schemas.MetricsOut(
        total_students=total,
        new_students_7d=db.scalar(select(func.count(U.id)).where(U.created_at >= week_ago)) or 0,
        activation_pct=_pct(n_activated, total), plan_creation_pct=_pct(n_planned, total),
        weekly_active_students=n_active, weekly_active_pct=_pct(n_active, total),
        task_completion_pct=_pct(tasks_done, tasks_total),
        feedback_count=fb_count, average_rating=round(float(fb_avg), 2) if fb_avg is not None else None,
        recent_feedback=[schemas.AdminFeedbackItem(rating=f.rating, comment=f.comment, created_at=f.created_at.strftime("%Y-%m-%d")) for f in recent],
    )
