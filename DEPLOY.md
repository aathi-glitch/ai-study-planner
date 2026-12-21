# Deploying Study Platform

## Option A – one server with Docker (simplest)
Needs a Linux server (1 GB RAM is enough for a pilot) with Docker and the Compose plugin.

```bash
cp .env.example .env        # set POSTGRES_PASSWORD, SECRET_KEY, PUBLIC_URL
docker compose up -d --build
```
The site is then on port 80. The database schema is created automatically (`alembic upgrade head` runs when the backend starts).

**HTTPS (required before real students use it):** put a TLS proxy in front, e.g.
- Caddy on the same server (automatic certificates) proxying your domain to `localhost:80`, or
- a Cloudflare / cloud load balancer in front of the server.
Then set `PUBLIC_URL=https://your-domain` in `.env` and run `docker compose up -d`.

### Backups
```bash
docker compose exec -T db pg_dump -U study study_platform | gzip > backup-$(date +%F).sql.gz
```
Schedule this daily (cron) and copy the files off the server. Test a restore at least once:
`gunzip -c backup.sql.gz | docker compose exec -T db psql -U study study_platform`

### Updating
```bash
git pull && docker compose up -d --build
```

## Option B – managed hosting
- **Database:** a managed PostgreSQL (Neon, Supabase, Render, Railway, AWS RDS …) → use its connection string as `DATABASE_URL`.
- **Backend:** deploy `backend/` as a Docker service (Render, Railway, Fly.io …). Set `DATABASE_URL`, `SECRET_KEY`, `CORS_ORIGINS` (your frontend URL).
- **Frontend:** build with `VITE_API_URL=https://your-api-host npm run build` and upload `dist/` to Netlify / Vercel / Cloudflare Pages (add a rewrite of all paths to `/index.html`).

## Pilot metrics and feedback
- Students see a **Feedback** tab (1–5 rating + optional comment).
- Staff listed in `ADMIN_EMAILS` get a **Admin** tab with aggregate numbers (activation, plan creation, weekly active, task completion, average rating, recent comments). No names or emails are shown.
- **Register your staff account first**, then share the site: sign-up does not verify emails, so an unregistered admin address could be claimed by someone else.
- Feedback comments are free text; tell students not to include personal details, and cover them in your privacy policy.

## Pre-launch checklist
- [ ] HTTPS on, `SECRET_KEY` is long and random, `.env` not in version control
- [ ] Daily database backups, and a restore tested
- [ ] Login rate limiting is built in (5 wrong passwords per account+IP, 5 minutes). It is per server process, so keep one backend worker; after deploying, confirm from a second device that one person's failed logins do not block another's
- [ ] Privacy policy page; decide the minimum age and the parental-consent approach for minors
- [ ] Native-speaker review of all translations
- [ ] Small pilot with real students before opening up
