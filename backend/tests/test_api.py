import os

os.environ["DATABASE_URL"] = "sqlite:///./test.db"

import pytest
from fastapi.testclient import TestClient

from app.database import Base, engine
from app.main import app
from app.ratelimit import feedback_by_user, login_by_account, login_by_ip, register_by_ip


@pytest.fixture()
def client():
    Base.metadata.drop_all(bind=engine)
    Base.metadata.create_all(bind=engine)
    for lim in (login_by_account, login_by_ip, register_by_ip, feedback_by_user):
        lim.reset()
    with TestClient(app) as c:
        yield c


def signup(client, email="a@example.com"):
    r = client.post("/api/auth/register", json={"email": email, "password": "password123", "full_name": "Asha"})
    assert r.status_code == 201, r.text
    t = client.post("/api/auth/login", data={"username": email, "password": "password123"}).json()["access_token"]
    return {"Authorization": f"Bearer {t}"}


def test_auth_flow(client):
    h = signup(client)
    assert client.get("/api/auth/me", headers=h).json()["email"] == "a@example.com"
    assert client.post("/api/auth/register", json={"email": "A@example.com", "password": "password123"}).status_code == 409
    assert client.post("/api/auth/login", data={"username": "a@example.com", "password": "wrong"}).status_code == 401
    assert client.get("/api/subjects").status_code == 401


def test_full_workflow_and_progress(client):
    h = signup(client)
    sub = client.post("/api/subjects", json={"name": "Maths"}, headers=h).json()
    topic = client.post(f"/api/subjects/{sub['id']}/topics", json={"name": "Algebra"}, headers=h).json()
    body = {"subject_id": sub["id"], "topic_id": topic["id"], "session_date": "2027-01-10",
            "start_time": "18:00:00", "duration_minutes": 45}
    s1 = client.post("/api/sessions", json=body, headers=h).json()
    client.post("/api/sessions", json=body, headers=h)
    assert client.patch(f"/api/sessions/{s1['id']}", json={"status": "completed"}, headers=h).json()["status"] == "completed"
    t = client.post("/api/tasks", json={"title": "Practice set", "subject_id": sub["id"]}, headers=h).json()
    client.patch(f"/api/tasks/{t['id']}", json={"status": "completed"}, headers=h)
    client.post("/api/exams", json={"name": "Unit test", "exam_date": "2027-02-01", "subject_id": sub["id"]}, headers=h)
    p = client.get("/api/progress", headers=h).json()
    assert p["total_sessions"] == 2 and p["completed_sessions"] == 1 and p["percent_complete"] == 50.0
    assert p["completed_tasks"] == 1
    assert p["by_subject"][0]["completed_minutes"] == 45
    assert len(client.get("/api/sessions?date_from=2027-01-11", headers=h).json()) == 0
    assert len(client.get("/api/exams", headers=h).json()) == 1


def test_users_cannot_see_each_others_data(client):
    h1, h2 = signup(client, "one@example.com"), signup(client, "two@example.com")
    sub = client.post("/api/subjects", json={"name": "Physics"}, headers=h1).json()
    assert client.get("/api/subjects", headers=h2).json() == []
    assert client.patch(f"/api/subjects/{sub['id']}", json={"name": "x"}, headers=h2).status_code == 404
    assert client.delete(f"/api/subjects/{sub['id']}", headers=h2).status_code == 404
    bad = {"subject_id": sub["id"], "session_date": "2027-01-10", "start_time": "09:00:00", "duration_minutes": 30}
    assert client.post("/api/sessions", json=bad, headers=h2).status_code == 404


def test_validation(client):
    h = signup(client)
    assert client.post("/api/subjects", json={"name": ""}, headers=h).status_code == 422
    sub = client.post("/api/subjects", json={"name": "Bio"}, headers=h).json()
    bad = {"subject_id": sub["id"], "session_date": "2027-01-10", "start_time": "09:00:00", "duration_minutes": 0}
    assert client.post("/api/sessions", json=bad, headers=h).status_code == 422


def test_login_rate_limit_locks_out_guessing_but_not_other_accounts(client):
    signup(client, "victim@example.com")
    for _ in range(5):
        assert client.post("/api/auth/login", data={"username": "victim@example.com", "password": "bad-guess"}).status_code == 401
    r = client.post("/api/auth/login", data={"username": "victim@example.com", "password": "password123"})
    assert r.status_code == 429 and "Retry-After" in r.headers
    other = client.post("/api/auth/login", data={"username": "nobody@example.com", "password": "x"})
    assert other.status_code == 401  # a different account is not locked by the first one


def test_successful_login_resets_failure_count(client):
    signup(client, "ok@example.com")
    for _ in range(4):
        client.post("/api/auth/login", data={"username": "ok@example.com", "password": "bad"})
    assert client.post("/api/auth/login", data={"username": "ok@example.com", "password": "password123"}).status_code == 200
    for _ in range(4):
        assert client.post("/api/auth/login", data={"username": "ok@example.com", "password": "bad"}).status_code == 401


def test_register_rate_limit(client):
    for i in range(10):
        assert client.post("/api/auth/register", json={"email": f"u{i}@example.com", "password": "password123"}).status_code == 201
    assert client.post("/api/auth/register", json={"email": "u99@example.com", "password": "password123"}).status_code == 429


def test_password_too_long_is_rejected(client):
    r = client.post("/api/auth/register", json={"email": "long@example.com", "password": "a" * 73})
    assert r.status_code == 422


def test_production_refuses_weak_config(monkeypatch):
    from app import config
    monkeypatch.setattr(config.settings, "environment", "production")
    monkeypatch.setattr(config.settings, "secret_key", config.DEFAULT_SECRET)
    with pytest.raises(RuntimeError):
        config.validate_settings()
    monkeypatch.setattr(config.settings, "secret_key", "x" * 40)
    monkeypatch.setattr(config.settings, "database_url", "sqlite:///./x.db")
    with pytest.raises(RuntimeError):
        config.validate_settings()
    monkeypatch.setattr(config.settings, "database_url", "postgresql+psycopg2://a:b@db/c")
    config.validate_settings()  # no error


def test_patch_with_null_does_not_crash(client):
    h = signup(client)
    sub = client.post("/api/subjects", json={"name": "Chem"}, headers=h).json()
    s = client.post("/api/sessions", json={"subject_id": sub["id"], "session_date": "2027-01-10",
                                           "start_time": "09:00:00", "duration_minutes": 30}, headers=h).json()
    for field in ("subject_id", "session_date", "start_time", "duration_minutes", "status"):
        r = client.patch(f"/api/sessions/{s['id']}", json={field: None}, headers=h)
        assert r.status_code == 200, (field, r.text)
    t = client.post("/api/tasks", json={"title": "x", "due_date": "2027-01-01"}, headers=h).json()
    assert client.patch(f"/api/tasks/{t['id']}", json={"title": None, "status": None}, headers=h).status_code == 200
    assert client.patch(f"/api/tasks/{t['id']}", json={"due_date": None}, headers=h).json()["due_date"] is None
    assert client.patch(f"/api/subjects/{sub['id']}", json={"name": None, "color": None}, headers=h).status_code == 200
    assert client.patch("/api/auth/me", json={"language": None}, headers=h).status_code == 200


def test_changing_subject_clears_topic(client):
    h = signup(client)
    a = client.post("/api/subjects", json={"name": "A"}, headers=h).json()
    b = client.post("/api/subjects", json={"name": "B"}, headers=h).json()
    tp = client.post(f"/api/subjects/{a['id']}/topics", json={"name": "t"}, headers=h).json()
    s = client.post("/api/sessions", json={"subject_id": a["id"], "topic_id": tp["id"], "session_date": "2027-01-10",
                                           "start_time": "09:00:00", "duration_minutes": 30}, headers=h).json()
    r = client.patch(f"/api/sessions/{s['id']}", json={"subject_id": b["id"]}, headers=h)
    assert r.status_code == 200 and r.json()["topic_id"] is None


def test_input_limits(client):
    h = signup(client)
    sub = client.post("/api/subjects", json={"name": "Bio"}, headers=h).json()
    big = {"subject_id": sub["id"], "session_date": "2027-01-10", "start_time": "09:00:00", "duration_minutes": 30, "notes": "x" * 2001}
    assert client.post("/api/sessions", json=big, headers=h).status_code == 422
    assert client.patch("/api/auth/me", json={"language": "xx"}, headers=h).status_code == 422
    assert client.patch("/api/auth/me", json={"language": "ta", "education_level": "college"}, headers=h).status_code == 200
    assert client.post("/api/exams", json={"name": "e", "exam_date": "2027-02-01", "revision_plan": "y" * 5001}, headers=h).status_code == 422


def test_rename_topic_and_edit_session_fields(client):
    h1, h2 = signup(client, "one@example.com"), signup(client, "two@example.com")
    sub = client.post("/api/subjects", json={"name": "Maths"}, headers=h1).json()
    tp = client.post(f"/api/subjects/{sub['id']}/topics", json={"name": "Algebra"}, headers=h1).json()
    assert client.patch(f"/api/subjects/{sub['id']}/topics/{tp['id']}", json={"name": "Geometry"}, headers=h1).json()["name"] == "Geometry"
    assert client.patch(f"/api/subjects/{sub['id']}/topics/{tp['id']}", json={"name": "Hacked"}, headers=h2).status_code == 404
    assert client.patch(f"/api/subjects/{sub['id']}/topics/{tp['id']}", json={"name": ""}, headers=h1).status_code == 422
    s = client.post("/api/sessions", json={"subject_id": sub["id"], "topic_id": tp["id"], "session_date": "2027-01-10",
                                           "start_time": "09:00:00", "duration_minutes": 30}, headers=h1).json()
    r = client.patch(f"/api/sessions/{s['id']}", json={"session_date": "2027-01-12", "start_time": "17:30:00", "duration_minutes": 60,
                                                         "topic_id": None, "notes": "revise"}, headers=h1).json()
    assert (r["session_date"], r["start_time"], r["duration_minutes"], r["topic_id"], r["notes"]) == ("2027-01-12", "17:30:00", 60, None, "revise")


# ---------- pilot feedback & metrics ----------
def test_feedback_validation_and_limit(client):
    h = signup(client)
    assert client.post("/api/feedback", json={"rating": 0}, headers=h).status_code == 422
    assert client.post("/api/feedback", json={"rating": 6}, headers=h).status_code == 422
    assert client.post("/api/feedback", json={"rating": 4, "comment": "x" * 2001}, headers=h).status_code == 422
    assert client.post("/api/feedback", json={"rating": 4}).status_code == 401
    for _ in range(5):
        assert client.post("/api/feedback", json={"rating": 5, "comment": "good"}, headers=h).status_code == 201
    assert client.post("/api/feedback", json={"rating": 5}, headers=h).status_code == 429


def test_admin_metrics_access_and_numbers(client, monkeypatch):
    from app import config
    monkeypatch.setattr(config.settings, "admin_emails", "Staff@Example.com")
    staff = signup(client, "staff@example.com")
    h1, h2 = signup(client, "one@example.com"), signup(client, "two@example.com")
    assert client.get("/api/auth/me", headers=staff).json()["is_admin"] is True
    assert client.get("/api/auth/me", headers=h1).json()["is_admin"] is False
    assert client.get("/api/admin/metrics", headers=h1).status_code == 403
    assert client.get("/api/admin/metrics").status_code == 401

    sub = client.post("/api/subjects", json={"name": "Maths"}, headers=h1).json()
    client.post("/api/sessions", json={"subject_id": sub["id"], "session_date": "2027-01-10", "start_time": "09:00:00", "duration_minutes": 30}, headers=h1)
    t = client.post("/api/tasks", json={"title": "x"}, headers=h1).json()
    client.patch(f"/api/tasks/{t['id']}", json={"status": "completed"}, headers=h1)
    client.post("/api/feedback", json={"rating": 5, "comment": "clear and useful"}, headers=h1)
    client.post("/api/feedback", json={"rating": 3}, headers=h2)

    m = client.get("/api/admin/metrics", headers=staff).json()
    assert m["total_students"] == 3 and m["new_students_7d"] == 3
    assert m["activation_pct"] == 33.3 and m["plan_creation_pct"] == 33.3
    assert m["weekly_active_students"] == 3 and m["weekly_active_pct"] == 100.0  # all three logged in just now
    assert m["task_completion_pct"] == 100.0
    assert m["feedback_count"] == 2 and m["average_rating"] == 4.0
    assert {"rating", "comment", "created_at"} == set(m["recent_feedback"][0])  # no identity fields
