# Study Platform – Frontend

React + Vite + Tailwind CSS. Pages: sign up / log in, dashboard (progress), subjects & topics, timetable builder (weekly calendar + list view),
tasks, exams & revision. All 8 languages from the product deck are included (English, Hindi, Tamil, Telugu, Kannada, Malayalam, Bengali, Marathi); the language switcher is on every screen. Translations should be reviewed by native speakers.

## Run locally
```bash
cd frontend
npm install
npm run dev          # http://localhost:5173  (calls to /api are proxied to http://localhost:8000)
```
Start the backend first (see ../backend/README.md).

## Production build
```bash
VITE_API_URL=https://your-api-host npm run build    # output in dist/
```
Set the backend `CORS_ORIGINS` to your frontend's URL.

## Adding a language
Add the language to `LANGUAGES` in `src/i18n.jsx` and a new block in `src/locales_more.js`.
Any missing key falls back to English.
