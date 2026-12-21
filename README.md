# Study Platform

A free, multilingual study-planning web platform for students across India (working title).
Students organise subjects and topics, build their own timetable, track tasks and exams, and see their progress.

| Part | Tech | Folder |
|---|---|---|
| Web app | React + Vite + Tailwind CSS | `frontend/` |
| API | Python FastAPI, SQLAlchemy, Alembic | `backend/` |
| Database | PostgreSQL (SQLite for quick local tests) | – |
| Deployment | Docker Compose + nginx | `docker-compose.yml`, `DEPLOY.md` |

## What is built (MVP)
- Accounts: sign up, log in, profile (education level, language)
- Subjects & topics (add, rename, recolour, delete)
- Timetable: weekly calendar and list view; add, edit, delete, mark pending / in progress / completed
- Tasks (due dates, status) and exams with a revision plan
- Dashboard: overall and per-subject progress, upcoming exams
- 8 languages: English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi
- Pilot tools: student feedback form and a staff-only metrics page (aggregate numbers only)
- Security basics: hashed passwords, login rate limiting, per-student data isolation, production config checks

Not built yet (by design, see the product deck's "later enhancements"): reminders, quizzes, AI assistance, richer analytics.
Not decided yet: minimum age / parental consent, privacy policy, final product name.

## Try it locally (about 5 minutes)
```bash
# 1. API
cd backend
python -m venv .venv && source .venv/bin/activate      # Windows: .venv\Scripts\activate
pip install -r requirements.txt
alembic upgrade head                                   # creates a local SQLite database
uvicorn app.main:app --reload                          # http://localhost:8000/docs

# 2. Web app (second terminal)
cd frontend
npm install
npm run dev                                            # http://localhost:5173
```

## Check it works
```bash
cd backend
pytest                                                 # 15 automated tests
python scripts/smoke_test.py                           # full student journey against the running server
```
Run the smoke test against your deployed site too: `BASE_URL=https://your-site python scripts/smoke_test.py`
(use `http://localhost` after `docker compose up` to test the nginx proxy as well).

## Run everything with Docker
```bash
cp .env.example .env     # set POSTGRES_PASSWORD, SECRET_KEY, PUBLIC_URL, ADMIN_EMAILS
docker compose up -d --build
```

## More
- `PILOT.md` – what to do before and during a pilot with real students
- `DEPLOY.md` – hosting, HTTPS, backups
- `backend/README.md`, `frontend/README.md` – details, endpoint list, adding a language
