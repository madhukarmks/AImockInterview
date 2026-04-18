"""
Backend API tests for InterviewAI.
Covers: auth (register/login/me/logout), interview LLM endpoints (generate-questions,
evaluate, verdict), CRUD (save/list/get), stats, and resume upload.
"""
import io
import os
import uuid
import pytest
import requests
from reportlab.pdfgen import canvas

BASE_URL = os.environ.get("REACT_APP_BACKEND_URL", "https://interview-coach-129.preview.emergentagent.com").rstrip("/")
API = f"{BASE_URL}/api"

DEMO_EMAIL = "demo@interviewai.com"
DEMO_PASSWORD = "Demo@12345"
DEMO_NAME = "Demo User"

LONG_TIMEOUT = 120  # AI endpoints


# ---------- Fixtures ----------
@pytest.fixture(scope="session")
def session():
    s = requests.Session()
    s.headers.update({"Content-Type": "application/json"})
    return s


@pytest.fixture(scope="session")
def auth(session):
    """Register-or-login the demo user and return (token, user)."""
    # Try login first (idempotent)
    r = session.post(f"{API}/auth/login",
                     json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD},
                     timeout=30)
    if r.status_code != 200:
        # Register
        r = session.post(f"{API}/auth/register",
                         json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD, "name": DEMO_NAME},
                         timeout=30)
        assert r.status_code in (200, 201), f"register failed {r.status_code}: {r.text}"
    data = r.json()
    assert "token" in data and "user" in data
    return data["token"], data["user"]


@pytest.fixture(scope="session")
def auth_headers(auth):
    token, _ = auth
    return {"Authorization": f"Bearer {token}", "Content-Type": "application/json"}


# ---------- Health ----------
def test_health_root():
    r = requests.get(f"{API}/", timeout=15)
    assert r.status_code == 200
    data = r.json()
    assert data.get("status") == "ok"


# ---------- Auth ----------
class TestAuth:
    def test_register_or_existing(self, session):
        r = session.post(f"{API}/auth/register",
                         json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD, "name": DEMO_NAME},
                         timeout=30)
        # Either 200 (first time) or 400 (already registered)
        assert r.status_code in (200, 400), r.text

    def test_login_success(self, session):
        r = session.post(f"{API}/auth/login",
                         json={"email": DEMO_EMAIL, "password": DEMO_PASSWORD},
                         timeout=30)
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data.get("token"), str) and data["token"]
        assert data["user"]["email"] == DEMO_EMAIL
        assert data["user"]["name"]

    def test_login_invalid(self, session):
        r = session.post(f"{API}/auth/login",
                         json={"email": DEMO_EMAIL, "password": "wrong"}, timeout=30)
        assert r.status_code == 401

    def test_me_bearer(self, auth_headers):
        r = requests.get(f"{API}/auth/me", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert data["email"] == DEMO_EMAIL

    def test_me_unauthorized(self):
        r = requests.get(f"{API}/auth/me", timeout=15)
        assert r.status_code == 401

    def test_logout(self, auth_headers):
        r = requests.post(f"{API}/auth/logout", headers=auth_headers, timeout=15)
        assert r.status_code == 200
        assert r.json().get("ok") is True


# ---------- Interview flow (LLM) ----------
class TestInterview:
    def test_generate_questions(self, auth_headers):
        r = requests.post(
            f"{API}/interviews/generate-questions",
            headers=auth_headers,
            json={"role": "Backend Engineer", "difficulty": "medium", "num_questions": 3},
            timeout=LONG_TIMEOUT,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        qs = data.get("questions")
        assert isinstance(qs, list) and 1 <= len(qs) <= 3
        assert all(isinstance(q, str) and q.strip() for q in qs)
        # stash for next test
        pytest.last_questions = qs

    def test_evaluate_answer(self, auth_headers):
        q = getattr(pytest, "last_questions", ["Explain REST vs GraphQL"])[0]
        r = requests.post(
            f"{API}/interviews/evaluate",
            headers=auth_headers,
            json={
                "question": q,
                "answer": "REST uses fixed resource endpoints with HTTP verbs; GraphQL exposes a single endpoint with a typed query language letting clients request exactly the fields they need, reducing over-fetching.",
                "role": "Backend Engineer",
                "difficulty": "medium",
            },
            timeout=LONG_TIMEOUT,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        for k in ("confidence", "clarity", "technical_accuracy"):
            v = data.get(k)
            assert isinstance(v, int) and 0 <= v <= 100, f"{k}={v}"
        assert "suggested_answer" in data
        assert "feedback" in data
        pytest.last_evaluation = data

    def test_verdict(self, auth_headers):
        evals = [{
            "confidence": 80, "clarity": 75, "technical_accuracy": 85
        }, {
            "confidence": 70, "clarity": 78, "technical_accuracy": 72
        }]
        r = requests.post(
            f"{API}/interviews/verdict",
            headers=auth_headers,
            json={"role": "Backend Engineer", "evaluations": evals},
            timeout=LONG_TIMEOUT,
        )
        assert r.status_code == 200, r.text
        data = r.json()
        assert data["verdict"] in ("Selected", "Rejected", "Maybe")
        assert isinstance(data.get("reasoning"), str)

    def test_save_list_get_interview(self, auth_headers):
        payload = {
            "role": "Backend Engineer",
            "difficulty": "medium",
            "duration_seconds": 600,
            "questions": [{
                "question": "Q1",
                "answer": "A1",
                "evaluation": {"confidence": 80, "clarity": 78, "technical_accuracy": 82,
                               "feedback": "ok", "suggested_answer": "ideal"}
            }],
            "overall": {"avg_confidence": 80, "avg_clarity": 78, "avg_technical": 82,
                        "verdict": "Selected", "reasoning": "Solid."}
        }
        r = requests.post(f"{API}/interviews/save", headers=auth_headers, json=payload, timeout=30)
        assert r.status_code == 200, r.text
        saved = r.json()
        iid = saved["interview_id"]
        assert iid.startswith("int_")
        assert saved["role"] == "Backend Engineer"

        # List
        r2 = requests.get(f"{API}/interviews", headers=auth_headers, timeout=30)
        assert r2.status_code == 200
        items = r2.json()["items"]
        assert any(i["interview_id"] == iid for i in items)

        # Detail
        r3 = requests.get(f"{API}/interviews/{iid}", headers=auth_headers, timeout=30)
        assert r3.status_code == 200
        assert r3.json()["interview_id"] == iid

        # 404 on bogus
        r4 = requests.get(f"{API}/interviews/int_doesnotexist", headers=auth_headers, timeout=30)
        assert r4.status_code == 404

    def test_stats(self, auth_headers):
        r = requests.get(f"{API}/interviews/stats", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert "total_interviews" in data
        assert "timeline" in data
        assert "verdicts" in data
        assert "averages" in data
        assert data["total_interviews"] >= 1


# ---------- Resume ----------
def _build_small_pdf() -> bytes:
    buf = io.BytesIO()
    c = canvas.Canvas(buf)
    c.drawString(100, 800, "Jane Doe - Software Engineer")
    c.drawString(100, 780, "Skills: Python, React, FastAPI, MongoDB, Docker, AWS")
    c.drawString(100, 760, "Experience: 3 years building web apps with Python and React.")
    c.drawString(100, 740, "Education: BS Computer Science")
    c.showPage()
    c.save()
    return buf.getvalue()


class TestResume:
    def test_resume_upload_pdf(self, auth):
        token, _ = auth
        pdf_bytes = _build_small_pdf()
        files = {"file": ("resume.pdf", pdf_bytes, "application/pdf")}
        headers = {"Authorization": f"Bearer {token}"}
        r = requests.post(f"{API}/resume/upload", headers=headers, files=files, timeout=LONG_TIMEOUT)
        assert r.status_code == 200, r.text
        data = r.json()
        assert isinstance(data.get("skills"), list)
        assert isinstance(data.get("summary"), str)

    def test_resume_get(self, auth_headers):
        r = requests.get(f"{API}/resume", headers=auth_headers, timeout=30)
        assert r.status_code == 200
        data = r.json()
        assert "skills" in data

    def test_resume_upload_rejects_non_pdf(self, auth):
        token, _ = auth
        files = {"file": ("r.txt", b"hello", "text/plain")}
        headers = {"Authorization": f"Bearer {token}"}
        r = requests.post(f"{API}/resume/upload", headers=headers, files=files, timeout=30)
        assert r.status_code == 400
