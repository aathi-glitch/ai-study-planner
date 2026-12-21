# Study Platform – Backend API

FastAPI + SQLAlchemy + PostgreSQL. Implements: student accounts, subjects & topics, manual timetable (sessions),
task tracking, exam/revision planner and a progress dashboard endpoint. Every record is scoped to the logged-in student.

## Run locally
```bash
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
cp .env.example .env                                   # set a strong SECRET_KEY
# PostgreSQL for local dev (or leave DATABASE_URL unset to use a local SQLite file):
docker run -d --name study-db -e POSTGRES_USER=study -e POSTGRES_PASSWORD=study -e POSTGRES_DB=study_platform -p 5432:5432 postgres:16
alembic upgrade head                                   # create / update the database tables
uvicorn app.main:app --reload
```
API docs: http://localhost:8000/docs

## Test
```bash
pytest
```

## Endpoints (all under /api, except where noted; all but register/login need a Bearer token)
| Area | Endpoints |
|---|---|
| Auth | POST /auth/register, POST /auth/login (form: username=email, password), GET/PATCH /auth/me |
| Subjects & topics | GET/POST /subjects, PATCH/DELETE /subjects/{id}, POST /subjects/{id}/topics, PATCH/DELETE /subjects/{id}/topics/{tid} |
| Timetable | GET (?date_from&date_to)/POST /sessions, PATCH/DELETE /sessions/{id} (status: pending, in_progress, completed) |
| Tasks | GET (?status)/POST /tasks, PATCH/DELETE /tasks/{id} |
| Exams | GET/POST /exams, PATCH/DELETE /exams/{id} |
| Progress | GET /progress (overall + per subject) |
| Feedback | POST /feedback (rating 1–5 + comment) |
| Staff | GET /admin/metrics (only emails in ADMIN_EMAILS) |
| Health | GET /health |

## Before public launch
- Database changes go through Alembic: edit `app/models.py`, then `alembic revision --autogenerate -m "describe change"` and `alembic upgrade head`.
- Set a long random `SECRET_KEY`, serve over HTTPS, restrict `CORS_ORIGINS`.
- Add rate limiting on login, and review privacy / parental-consent requirements for minors.

## Security measures in place
- Passwords hashed with bcrypt (max 72 bytes enforced); unknown emails take as long as wrong passwords.
- Login limited to 5 wrong attempts per account+IP per 5 minutes (plus a per-IP cap); sign-ups limited per IP. In-memory, so run a single backend worker or move limits to the proxy / Redis.
- Every record is checked against the logged-in student; other students' data returns "not found".
- `ENVIRONMENT=production` refuses to start with a weak `SECRET_KEY` or SQLite; `DOCS_ENABLED=false` hides `/docs`.
- Input limits on text fields, and the language / education values are restricted to known options.
- Tokens last 60 minutes (`ACCESS_TOKEN_EXPIRE_MINUTES`); the web app stores the token in localStorage, so keep the site free of third-party scripts.
