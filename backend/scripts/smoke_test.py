"""End-to-end check against a RUNNING server (local, staging or production).

    python scripts/smoke_test.py                       # http://localhost:8000
    BASE_URL=https://your-site.example python scripts/smoke_test.py

Creates one throwaway student (smoke-<random>@example.com) and walks through the main journey.
It deletes the subject, task and exam it creates; the throwaway account itself stays, so prefer staging.
Through nginx/Docker use BASE_URL=http://localhost (port 80), which also tests the proxy.
"""
import os
import secrets
import sys

import httpx

BASE = os.environ.get("BASE_URL", "http://localhost:8000").rstrip("/")
steps = []


def check(name, ok, detail=""):
    steps.append(ok)
    print(("PASS  " if ok else "FAIL  ") + name + ("" if ok else f"  -> {detail}"))
    return ok


def main():
    c = httpx.Client(base_url=BASE + "/api", timeout=20)
    email, pw = f"smoke-{secrets.token_hex(4)}@example.com", secrets.token_urlsafe(12)

    check("health", c.get("/health").json() == {"status": "ok"})
    r = c.post("/auth/register", json={"email": email, "password": pw, "full_name": "Smoke Test", "education_level": "school", "language": "hi"})
    check("register", r.status_code == 201, r.text)
    r = c.post("/auth/login", data={"username": email, "password": pw})
    if not check("login", r.status_code == 200, r.text):
        return
    h = {"Authorization": f"Bearer {r.json()['access_token']}"}
    check("wrong password rejected", c.post("/auth/login", data={"username": email, "password": "wrong-password"}).status_code == 401)
    check("profile", c.get("/auth/me", headers=h).json()["language"] == "hi")
    check("requires login", c.get("/subjects").status_code == 401)

    sub = c.post("/subjects", json={"name": "Maths", "color": "#2962B4"}, headers=h).json()
    topic = c.post(f"/subjects/{sub['id']}/topics", json={"name": "Algebra"}, headers=h).json()
    check("subject + topic", bool(sub.get("id")) and bool(topic.get("id")))
    s = c.post("/sessions", json={"subject_id": sub["id"], "topic_id": topic["id"], "session_date": "2030-01-10",
                                   "start_time": "18:00:00", "duration_minutes": 45}, headers=h)
    check("create session", s.status_code == 201, s.text)
    sid = s.json()["id"]
    check("complete session", c.patch(f"/sessions/{sid}", json={"status": "completed"}, headers=h).json()["status"] == "completed")
    t = c.post("/tasks", json={"title": "Practice set", "subject_id": sub["id"]}, headers=h).json()
    c.patch(f"/tasks/{t['id']}", json={"status": "completed"}, headers=h)
    e = c.post("/exams", json={"name": "Unit test", "exam_date": "2030-02-01", "subject_id": sub["id"]}, headers=h).json()
    p = c.get("/progress", headers=h).json()
    check("progress", p["completed_sessions"] == 1 and p["completed_tasks"] == 1 and p["percent_complete"] == 100.0, str(p))
    check("feedback", c.post("/feedback", json={"rating": 5, "comment": "smoke test"}, headers=h).status_code == 201)
    check("staff page is staff-only", c.get("/admin/metrics", headers=h).status_code == 403)

    c.delete(f"/tasks/{t['id']}", headers=h)
    c.delete(f"/exams/{e['id']}", headers=h)
    c.delete(f"/subjects/{sub['id']}", headers=h)  # also removes its sessions
    check("cleanup", c.get("/subjects", headers=h).json() == [])


if __name__ == "__main__":
    try:
        main()
    except httpx.HTTPError as err:
        print(f"FAIL  cannot reach {BASE}: {err}")
        sys.exit(2)
    print(f"\n{sum(steps)}/{len(steps)} checks passed")
    sys.exit(0 if all(steps) else 1)
