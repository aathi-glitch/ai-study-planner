from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware

from . import models  # noqa: F401  (register tables)
from .config import settings, validate_settings
from .routers import admin, auth, exams, feedback, progress, sessions, subjects, tasks


# Database schema is managed by Alembic: run `alembic upgrade head` before starting.
validate_settings()
app = FastAPI(
    title="Study Platform API", version="0.1.0",
    docs_url="/docs" if settings.docs_enabled else None,
    redoc_url=None, openapi_url="/openapi.json" if settings.docs_enabled else None,
)
app.add_middleware(
    CORSMiddleware,
    allow_origins=[o.strip() for o in settings.cors_origins.split(",") if o.strip()],
    allow_credentials=True, allow_methods=["*"], allow_headers=["*"],
)
for r in (auth, subjects, sessions, tasks, exams, progress, feedback, admin):
    app.include_router(r.router)


@app.get("/api/health", tags=["meta"])
def health():
    return {"status": "ok"}
