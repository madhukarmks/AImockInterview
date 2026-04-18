"""
AI Mock Interview Backend
- JWT email/password auth + Emergent Google OAuth
- GPT-5.2 via emergentintegrations for question generation & answer evaluation
- Resume PDF parsing + skill extraction
- Interview session persistence & analytics
"""
import os
import json
import uuid
import logging
import hashlib
import re
from io import BytesIO
from pathlib import Path
from datetime import datetime, timezone, timedelta
from typing import List, Optional

from fastapi import FastAPI, APIRouter, HTTPException, Depends, Request, Response, UploadFile, File
from fastapi.security import HTTPBearer
from dotenv import load_dotenv
from starlette.middleware.cors import CORSMiddleware
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel, Field, EmailStr
import bcrypt
import jwt as pyjwt
import httpx
from pypdf import PdfReader

from emergentintegrations.llm.chat import LlmChat, UserMessage

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
JWT_SECRET = os.environ["JWT_SECRET"]
EMERGENT_LLM_KEY = os.environ["EMERGENT_LLM_KEY"]

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="InterviewAI Backend")
api = APIRouter(prefix="/api")

logging.basicConfig(level=logging.INFO)
logger = logging.getLogger("interviewai")

# ===================== Models =====================
class RegisterInput(BaseModel):
    email: EmailStr
    password: str
    name: str

class LoginInput(BaseModel):
    email: EmailStr
    password: str

class User(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    provider: str = "jwt"
    created_at: datetime

class QuestionGenInput(BaseModel):
    role: str
    difficulty: str = "medium"
    num_questions: int = 5
    skills: Optional[List[str]] = None

class EvaluateInput(BaseModel):
    question: str
    answer: str
    role: str
    difficulty: str = "medium"

class InterviewSave(BaseModel):
    role: str
    difficulty: str
    duration_seconds: int
    questions: List[dict]  # [{question, answer, evaluation}]
    overall: dict  # {avg_confidence, avg_clarity, avg_technical, verdict, reasoning}

# ===================== Auth Helpers =====================
def hash_password(pwd: str) -> str:
    return bcrypt.hashpw(pwd.encode(), bcrypt.gensalt()).decode()

def verify_password(pwd: str, hashed: str) -> bool:
    try:
        return bcrypt.checkpw(pwd.encode(), hashed.encode())
    except Exception:
        return False

def create_jwt(user_id: str) -> str:
    payload = {
        "user_id": user_id,
        "exp": datetime.now(timezone.utc) + timedelta(days=7),
        "iat": datetime.now(timezone.utc),
    }
    return pyjwt.encode(payload, JWT_SECRET, algorithm="HS256")

async def _user_from_jwt(token: str) -> Optional[dict]:
    try:
        payload = pyjwt.decode(token, JWT_SECRET, algorithms=["HS256"])
        user_id = payload.get("user_id")
        if not user_id:
            return None
        return await db.users.find_one({"user_id": user_id}, {"_id": 0})
    except Exception:
        return None

async def _user_from_session(token: str) -> Optional[dict]:
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        return None
    expires = session.get("expires_at")
    if isinstance(expires, str):
        expires = datetime.fromisoformat(expires)
    if expires and expires.tzinfo is None:
        expires = expires.replace(tzinfo=timezone.utc)
    if expires and expires < datetime.now(timezone.utc):
        return None
    return await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})

async def get_current_user(request: Request) -> dict:
    token = request.cookies.get("session_token")
    if not token:
        auth = request.headers.get("authorization") or request.headers.get("Authorization")
        if auth and auth.lower().startswith("bearer "):
            token = auth.split(" ", 1)[1].strip()
    if not token:
        raise HTTPException(status_code=401, detail="Not authenticated")

    user = await _user_from_jwt(token)
    if not user:
        user = await _user_from_session(token)
    if not user:
        raise HTTPException(status_code=401, detail="Invalid or expired session")
    return user

def _set_session_cookie(response: Response, token: str):
    response.set_cookie(
        key="session_token",
        value=token,
        max_age=7 * 24 * 60 * 60,
        path="/",
        httponly=True,
        secure=True,
        samesite="none",
    )

def _public_user(u: dict) -> dict:
    return {
        "user_id": u["user_id"],
        "email": u["email"],
        "name": u.get("name", ""),
        "picture": u.get("picture"),
        "provider": u.get("provider", "jwt"),
    }

# ===================== LLM helpers =====================
async def _llm(system: str) -> LlmChat:
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=f"s_{uuid.uuid4().hex[:10]}",
        system_message=system,
    ).with_model("openai", "gpt-5.2")
    return chat

def _extract_json(text: str):
    if not text:
        return None
    # strip code fences
    t = text.strip()
    t = re.sub(r"^```(?:json)?", "", t).strip()
    t = re.sub(r"```$", "", t).strip()
    # find first {...} or [...] block
    m = re.search(r"(\{[\s\S]*\}|\[[\s\S]*\])", t)
    if not m:
        return None
    try:
        return json.loads(m.group(1))
    except Exception:
        try:
            return json.loads(t)
        except Exception:
            return None

# ===================== Auth endpoints =====================
@api.post("/auth/register")
async def register(payload: RegisterInput, response: Response):
    existing = await db.users.find_one({"email": payload.email.lower()}, {"_id": 0})
    if existing:
        raise HTTPException(status_code=400, detail="Email already registered")
    user_id = f"user_{uuid.uuid4().hex[:12]}"
    user_doc = {
        "user_id": user_id,
        "email": payload.email.lower(),
        "name": payload.name,
        "password_hash": hash_password(payload.password),
        "provider": "jwt",
        "picture": None,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.users.insert_one(user_doc)
    token = create_jwt(user_id)
    _set_session_cookie(response, token)
    return {"token": token, "user": _public_user(user_doc)}

@api.post("/auth/login")
async def login(payload: LoginInput, response: Response):
    user = await db.users.find_one({"email": payload.email.lower()}, {"_id": 0})
    if not user or not user.get("password_hash"):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    if not verify_password(payload.password, user["password_hash"]):
        raise HTTPException(status_code=401, detail="Invalid credentials")
    token = create_jwt(user["user_id"])
    _set_session_cookie(response, token)
    return {"token": token, "user": _public_user(user)}

@api.post("/auth/google/session")
async def google_session(request: Request, response: Response):
    body = await request.json()
    session_id = body.get("session_id")
    if not session_id:
        raise HTTPException(status_code=400, detail="session_id required")
    async with httpx.AsyncClient(timeout=15.0) as c:
        resp = await c.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": session_id},
        )
    if resp.status_code != 200:
        raise HTTPException(status_code=401, detail="Invalid session")
    data = resp.json()
    email = data.get("email", "").lower()
    name = data.get("name", "")
    picture = data.get("picture")
    session_token = data.get("session_token")
    if not email or not session_token:
        raise HTTPException(status_code=400, detail="Incomplete OAuth data")

    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name or existing.get("name"), "picture": picture}},
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "provider": "google",
            "created_at": datetime.now(timezone.utc).isoformat(),
        })

    expires = datetime.now(timezone.utc) + timedelta(days=7)
    await db.user_sessions.insert_one({
        "user_id": user_id,
        "session_token": session_token,
        "expires_at": expires.isoformat(),
        "created_at": datetime.now(timezone.utc).isoformat(),
    })
    user = await db.users.find_one({"user_id": user_id}, {"_id": 0})
    response.set_cookie(
        key="session_token",
        value=session_token,
        max_age=7 * 24 * 60 * 60,
        path="/",
        httponly=True,
        secure=True,
        samesite="none",
    )
    return {"token": session_token, "user": _public_user(user)}

@api.get("/auth/me")
async def me(user: dict = Depends(get_current_user)):
    return _public_user(user)

@api.post("/auth/logout")
async def logout(request: Request, response: Response):
    token = request.cookies.get("session_token")
    if token:
        await db.user_sessions.delete_many({"session_token": token})
    response.delete_cookie("session_token", path="/")
    return {"ok": True}

# ===================== Interview endpoints =====================
QUESTION_SYS = (
    "You are an expert technical interviewer. Generate realistic, thoughtful interview questions. "
    "Return STRICT JSON only, no markdown. Format: {\"questions\": [\"q1\", \"q2\", ...]}."
)

EVAL_SYS = (
    "You are an elite interview coach evaluating a candidate's answer. "
    "Score fairly with integers 0-100. Return STRICT JSON only: "
    "{\"confidence\": int, \"clarity\": int, \"technical_accuracy\": int, "
    "\"strengths\": [\"...\"], \"improvements\": [\"...\"], "
    "\"suggested_answer\": \"...\", \"feedback\": \"1-3 sentence summary\"}"
)

VERDICT_SYS = (
    "You are a senior hiring manager. Given interview performance, render a final verdict. "
    "Return STRICT JSON: {\"verdict\": \"Selected\"|\"Rejected\"|\"Maybe\", \"reasoning\": \"2-3 sentences\"}"
)

@api.post("/interviews/generate-questions")
async def generate_questions(payload: QuestionGenInput, user: dict = Depends(get_current_user)):
    skills_txt = ""
    if payload.skills:
        skills_txt = f" The candidate's resume highlights these skills: {', '.join(payload.skills[:15])}. Tailor 1-2 questions to these skills."
    prompt = (
        f"Generate {payload.num_questions} interview questions for a {payload.role} role, "
        f"difficulty {payload.difficulty}. Mix behavioral and technical where appropriate.{skills_txt} "
        "Output JSON only."
    )
    chat = await _llm(QUESTION_SYS)
    raw = await chat.send_message(UserMessage(text=prompt))
    data = _extract_json(raw) or {}
    questions = data.get("questions") if isinstance(data, dict) else data
    if not isinstance(questions, list) or not questions:
        raise HTTPException(status_code=502, detail="AI question generation failed")
    questions = [str(q).strip() for q in questions if str(q).strip()][: payload.num_questions]
    return {"questions": questions}

@api.post("/interviews/evaluate")
async def evaluate(payload: EvaluateInput, user: dict = Depends(get_current_user)):
    prompt = (
        f"Role: {payload.role}\nDifficulty: {payload.difficulty}\n"
        f"Question: {payload.question}\nCandidate's Answer: {payload.answer or '(no answer provided)'}\n\n"
        "Evaluate strictly. Output JSON only."
    )
    chat = await _llm(EVAL_SYS)
    raw = await chat.send_message(UserMessage(text=prompt))
    data = _extract_json(raw)
    if not isinstance(data, dict):
        raise HTTPException(status_code=502, detail="AI evaluation failed")
    # Clamp scores
    for k in ("confidence", "clarity", "technical_accuracy"):
        v = data.get(k, 0)
        try:
            v = max(0, min(100, int(v)))
        except Exception:
            v = 0
        data[k] = v
    data.setdefault("strengths", [])
    data.setdefault("improvements", [])
    data.setdefault("suggested_answer", "")
    data.setdefault("feedback", "")
    return data

@api.post("/interviews/verdict")
async def verdict(request: Request, user: dict = Depends(get_current_user)):
    body = await request.json()
    role = body.get("role", "candidate")
    evaluations = body.get("evaluations", [])
    if not evaluations:
        raise HTTPException(status_code=400, detail="evaluations required")
    summary_lines = []
    for i, e in enumerate(evaluations, 1):
        summary_lines.append(
            f"Q{i} scores -> confidence:{e.get('confidence')}, clarity:{e.get('clarity')}, technical:{e.get('technical_accuracy')}"
        )
    prompt = (
        f"Role: {role}\n" + "\n".join(summary_lines) +
        "\n\nBased on these scores, give a final hiring verdict. JSON only."
    )
    chat = await _llm(VERDICT_SYS)
    raw = await chat.send_message(UserMessage(text=prompt))
    data = _extract_json(raw) or {}
    v = data.get("verdict", "Maybe")
    if v not in ("Selected", "Rejected", "Maybe"):
        v = "Maybe"
    return {"verdict": v, "reasoning": data.get("reasoning", "")}

@api.post("/interviews/save")
async def save_interview(payload: InterviewSave, user: dict = Depends(get_current_user)):
    interview_id = f"int_{uuid.uuid4().hex[:12]}"
    doc = {
        "interview_id": interview_id,
        "user_id": user["user_id"],
        "role": payload.role,
        "difficulty": payload.difficulty,
        "duration_seconds": payload.duration_seconds,
        "questions": payload.questions,
        "overall": payload.overall,
        "created_at": datetime.now(timezone.utc).isoformat(),
    }
    await db.interviews.insert_one(doc)
    doc.pop("_id", None)
    return doc

@api.get("/interviews")
async def list_interviews(user: dict = Depends(get_current_user)):
    cursor = db.interviews.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", -1)
    items = await cursor.to_list(200)
    return {"items": items}

@api.get("/interviews/stats")
async def interview_stats(user: dict = Depends(get_current_user)):
    cursor = db.interviews.find({"user_id": user["user_id"]}, {"_id": 0}).sort("created_at", 1)
    items = await cursor.to_list(500)

    timeline = []
    role_counts = {}
    selected = rejected = maybe = 0
    sum_conf = sum_clarity = sum_tech = 0
    n = 0
    for it in items:
        overall = it.get("overall") or {}
        timeline.append({
            "date": it.get("created_at", "")[:10],
            "confidence": overall.get("avg_confidence", 0),
            "clarity": overall.get("avg_clarity", 0),
            "technical": overall.get("avg_technical", 0),
            "role": it.get("role"),
        })
        role_counts[it.get("role", "Unknown")] = role_counts.get(it.get("role", "Unknown"), 0) + 1
        v = overall.get("verdict", "Maybe")
        if v == "Selected":
            selected += 1
        elif v == "Rejected":
            rejected += 1
        else:
            maybe += 1
        sum_conf += overall.get("avg_confidence", 0) or 0
        sum_clarity += overall.get("avg_clarity", 0) or 0
        sum_tech += overall.get("avg_technical", 0) or 0
        n += 1

    avg = lambda s: round(s / n, 1) if n else 0
    return {
        "total_interviews": n,
        "timeline": timeline,
        "roles": [{"role": k, "count": v} for k, v in role_counts.items()],
        "verdicts": {"selected": selected, "rejected": rejected, "maybe": maybe},
        "averages": {
            "confidence": avg(sum_conf),
            "clarity": avg(sum_clarity),
            "technical": avg(sum_tech),
        },
    }

@api.get("/interviews/{interview_id}")
async def get_interview(interview_id: str, user: dict = Depends(get_current_user)):
    it = await db.interviews.find_one(
        {"interview_id": interview_id, "user_id": user["user_id"]}, {"_id": 0}
    )
    if not it:
        raise HTTPException(status_code=404, detail="Not found")
    return it

# ===================== Resume =====================
@api.post("/resume/upload")
async def resume_upload(file: UploadFile = File(...), user: dict = Depends(get_current_user)):
    if not file.filename.lower().endswith(".pdf"):
        raise HTTPException(status_code=400, detail="Only PDF supported")
    data = await file.read()
    if len(data) > 10 * 1024 * 1024:
        raise HTTPException(status_code=400, detail="File too large (max 10MB)")
    try:
        reader = PdfReader(BytesIO(data))
        text_parts = []
        for page in reader.pages[:10]:
            text_parts.append(page.extract_text() or "")
        text = "\n".join(text_parts).strip()
    except Exception as e:
        raise HTTPException(status_code=400, detail=f"Unable to parse PDF: {e}")
    if not text:
        raise HTTPException(status_code=400, detail="No extractable text in PDF")

    # Send to LLM for skill extraction + summary
    sys = (
        "You are a resume parser. Extract the top skills and a short role-fit summary. "
        "Return JSON only: {\"skills\": [\"...up to 15...\"], \"summary\": \"2-3 sentences\", "
        "\"suggested_roles\": [\"Software Developer\", \"Data Analyst\"]}"
    )
    chat = await _llm(sys)
    raw = await chat.send_message(UserMessage(text=f"Resume text:\n\n{text[:8000]}"))
    parsed = _extract_json(raw) or {}
    skills = parsed.get("skills") or []
    skills = [str(s).strip() for s in skills if str(s).strip()][:15]
    result = {
        "skills": skills,
        "summary": parsed.get("summary", ""),
        "suggested_roles": parsed.get("suggested_roles", []),
    }

    await db.resumes.update_one(
        {"user_id": user["user_id"]},
        {"$set": {
            "user_id": user["user_id"],
            "skills": skills,
            "summary": result["summary"],
            "suggested_roles": result["suggested_roles"],
            "filename": file.filename,
            "updated_at": datetime.now(timezone.utc).isoformat(),
        }},
        upsert=True,
    )
    return result

@api.get("/resume")
async def get_resume(user: dict = Depends(get_current_user)):
    doc = await db.resumes.find_one({"user_id": user["user_id"]}, {"_id": 0})
    return doc or {"skills": [], "summary": "", "suggested_roles": []}

# ===================== Health =====================
@api.get("/")
async def root():
    return {"status": "ok", "service": "InterviewAI"}

app.include_router(api)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

@app.on_event("shutdown")
async def shutdown():
    client.close()
