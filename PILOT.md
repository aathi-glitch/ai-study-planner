# Pilot checklist

Goal from the product deck: test with a small, diverse student group and learn from real usage before scaling.

## Decisions only you can make (blockers before real students)
- [ ] **Minimum age and parental consent.** Many students are under 18. India's data-protection law (DPDP Act 2023) has special rules for children's data. Get legal advice, decide the rule, then the sign-up screen can enforce it.
- [ ] **Privacy policy** in plain language (what is stored: email, password hash, subjects, sessions, tasks, exams, feedback; who can see it; how to delete it) and a contact address for questions.
- [ ] **Account deletion.** Decide how a student (or parent) can ask for their data to be deleted; today this is a manual database task.
- [ ] **Product name and domain.**
- [ ] **Who is the pilot group?** (e.g. 20–50 students across levels and languages)

## Technical steps
- [ ] Deploy with `DEPLOY.md` (HTTPS on, strong `SECRET_KEY`, `ENVIRONMENT=production`)
- [ ] Register **your staff account first**, then set `ADMIN_EMAILS` and restart
- [ ] Run `python scripts/smoke_test.py` against the live site
- [ ] Set up daily database backups and test one restore
- [ ] Ask native speakers to review the Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali and Marathi text (`frontend/src/i18n.jsx`, `locales_more.js`)
- [ ] Try the app on a cheap Android phone and on a slow connection
- [ ] Check login limits from two devices (one person's wrong passwords must not block another)

## During the pilot (weekly)
- Open the **Admin** tab: activation, plan creation, weekly active, task completion, rating
- Read new feedback comments; note the top three confusions or requests
- Fix and redeploy small issues (`git pull && docker compose up -d --build`)

## Success signals (from the deck)
| Measure | Question | Where to look |
|---|---|---|
| Activation | Can a new student create a first timetable? | Admin → Activation |
| Plan creation | Do students add subjects and schedule sessions? | Admin → Plan creation |
| Weekly engagement | Do students return to follow their plans? | Admin → Weekly active |
| Task completion | Are planned tasks marked complete? | Admin → Task completion |
| User feedback | Is the platform clear and useful? | Admin → Average rating + comments |

Decide in advance what "good enough to continue" means (for example: more than half of students create a first session in week 1, and an average rating of at least 4).
