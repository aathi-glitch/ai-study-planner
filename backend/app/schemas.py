from datetime import date, time
from typing import Literal

from pydantic import BaseModel, ConfigDict, EmailStr, Field, field_validator

Status = Literal["pending", "in_progress", "completed"]
Lang = Literal["en", "hi", "ta", "te", "kn", "ml", "bn", "mr"]
Education = Literal["", "school", "college", "competitive"]


class ORM(BaseModel):
    model_config = ConfigDict(from_attributes=True)


# ---- auth / profile ----
class UserCreate(BaseModel):
    email: EmailStr
    password: str = Field(min_length=8, max_length=128)
    full_name: str = Field(default="", max_length=120)
    education_level: Education = ""
    language: Lang = "en"

    @field_validator("password")
    @classmethod
    def password_fits_bcrypt(cls, v: str) -> str:
        if len(v.encode()) > 72:
            raise ValueError("Password is too long (maximum 72 bytes)")
        return v


class UserUpdate(BaseModel):
    full_name: str | None = Field(default=None, max_length=120)
    education_level: Education | None = None
    language: Lang | None = None


class UserOut(ORM):
    id: int
    email: EmailStr
    full_name: str
    education_level: str
    language: str
    is_admin: bool = False


class Token(BaseModel):
    access_token: str
    token_type: str = "bearer"


# ---- subjects / topics ----
class TopicCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)


class TopicUpdate(BaseModel):
    name: str = Field(min_length=1, max_length=160)


class TopicOut(ORM):
    id: int
    subject_id: int
    name: str


class SubjectCreate(BaseModel):
    name: str = Field(min_length=1, max_length=120)
    color: str = Field(default="#2962B4", pattern=r"^#[0-9A-Fa-f]{6}$")


class SubjectUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=120)
    color: str | None = Field(default=None, pattern=r"^#[0-9A-Fa-f]{6}$")


class SubjectOut(ORM):
    id: int
    name: str
    color: str
    topics: list[TopicOut] = []


# ---- sessions ----
class SessionCreate(BaseModel):
    subject_id: int
    topic_id: int | None = None
    session_date: date
    start_time: time
    duration_minutes: int = Field(gt=0, le=720)
    notes: str = Field(default="", max_length=2000)


class SessionUpdate(BaseModel):
    subject_id: int | None = None
    topic_id: int | None = None
    session_date: date | None = None
    start_time: time | None = None
    duration_minutes: int | None = Field(default=None, gt=0, le=720)
    status: Status | None = None
    notes: str | None = Field(default=None, max_length=2000)


class SessionOut(ORM):
    id: int
    subject_id: int
    topic_id: int | None
    session_date: date
    start_time: time
    duration_minutes: int
    status: Status
    notes: str


# ---- tasks ----
class TaskCreate(BaseModel):
    title: str = Field(min_length=1, max_length=200)
    subject_id: int | None = None
    due_date: date | None = None


class TaskUpdate(BaseModel):
    title: str | None = Field(default=None, min_length=1, max_length=200)
    subject_id: int | None = None
    due_date: date | None = None
    status: Status | None = None


class TaskOut(ORM):
    id: int
    title: str
    subject_id: int | None
    due_date: date | None
    status: Status


# ---- exams ----
class ExamCreate(BaseModel):
    name: str = Field(min_length=1, max_length=160)
    exam_date: date
    subject_id: int | None = None
    revision_plan: str = Field(default="", max_length=5000)


class ExamUpdate(BaseModel):
    name: str | None = Field(default=None, min_length=1, max_length=160)
    exam_date: date | None = None
    subject_id: int | None = None
    revision_plan: str | None = Field(default=None, max_length=5000)


class ExamOut(ORM):
    id: int
    name: str
    exam_date: date
    subject_id: int | None
    revision_plan: str


# ---- progress ----
class SubjectProgress(BaseModel):
    subject_id: int
    subject_name: str
    total_sessions: int
    completed_sessions: int
    completed_minutes: int
    percent_complete: float


class ProgressOut(BaseModel):
    total_sessions: int
    completed_sessions: int
    percent_complete: float
    total_tasks: int
    completed_tasks: int
    by_subject: list[SubjectProgress]


# ---- feedback & pilot metrics ----
class FeedbackCreate(BaseModel):
    rating: int = Field(ge=1, le=5)
    comment: str = Field(default="", max_length=2000)


class FeedbackOut(ORM):
    id: int
    rating: int
    comment: str


class AdminFeedbackItem(BaseModel):  # no student identity on purpose
    rating: int
    comment: str
    created_at: str


class MetricsOut(BaseModel):
    total_students: int
    new_students_7d: int
    activation_pct: float        # students with at least one study session
    plan_creation_pct: float     # students with at least one subject AND one session
    weekly_active_students: int  # logged in within the last 7 days
    weekly_active_pct: float
    task_completion_pct: float
    feedback_count: int
    average_rating: float | None
    recent_feedback: list[AdminFeedbackItem]
