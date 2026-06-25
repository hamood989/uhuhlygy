"""Arabic Quiz Game backend.

FastAPI app providing:
- Emergent Google Auth session bootstrap
- Categories & difficulties metadata
- Seeded Arabic quiz questions (5 categories x 3 difficulties x 15 questions)
- Score submission & global leaderboard
- AI-generated endless challenge questions (Claude Sonnet 4.5 via Emergent LLM Key)
"""

from __future__ import annotations

import json
import logging
import os
import random
import re
import uuid
from datetime import datetime, timedelta, timezone
from pathlib import Path
from typing import List, Optional

import httpx
from dotenv import load_dotenv
from fastapi import APIRouter, FastAPI, Header, HTTPException
from motor.motor_asyncio import AsyncIOMotorClient
from pydantic import BaseModel
from starlette.middleware.cors import CORSMiddleware

from seed_data import CATEGORIES, DIFFICULTIES, get_seed_documents

ROOT_DIR = Path(__file__).parent
load_dotenv(ROOT_DIR / ".env")

MONGO_URL = os.environ["MONGO_URL"]
DB_NAME = os.environ["DB_NAME"]
EMERGENT_LLM_KEY = os.environ.get("EMERGENT_LLM_KEY", "")

client = AsyncIOMotorClient(MONGO_URL)
db = client[DB_NAME]

app = FastAPI(title="Quiz Game Arabic")
api_router = APIRouter(prefix="/api")

logging.basicConfig(
    level=logging.INFO,
    format="%(asctime)s - %(name)s - %(levelname)s - %(message)s",
)
logger = logging.getLogger("quiz-api")


class SessionInput(BaseModel):
    session_token: str


class UserOut(BaseModel):
    user_id: str
    email: str
    name: str
    picture: Optional[str] = None
    total_score: int = 0
    games_played: int = 0


class CategoryOut(BaseModel):
    id: str
    name_ar: str
    icon: str


class DifficultyOut(BaseModel):
    id: str
    name_ar: str
    points_per_q: int
    time_per_q: int
    lives: int


class QuestionPublic(BaseModel):
    id: str
    question: str
    options: List[str]
    category: str
    difficulty: str


class QuizStartOut(BaseModel):
    questions: List[QuestionPublic]
    correct_map: dict


class SubmitScoreIn(BaseModel):
    category: str
    difficulty: str
    score: int
    correct_count: int
    total_questions: int


class ScoreOut(BaseModel):
    id: str
    user_id: str
    user_name: str
    user_picture: Optional[str] = None
    category: str
    difficulty: str
    score: int
    correct_count: int
    total_questions: int
    created_at: str


class AIQuestionsIn(BaseModel):
    count: int = 10


def utcnow() -> datetime:
    return datetime.now(timezone.utc)


def to_aware(dt: datetime) -> datetime:
    if dt.tzinfo is None:
        return dt.replace(tzinfo=timezone.utc)
    return dt


async def get_current_user(authorization: Optional[str] = Header(default=None)) -> dict:
    if not authorization or not authorization.lower().startswith("bearer "):
        raise HTTPException(status_code=401, detail="غير مصرح")
    token = authorization.split(" ", 1)[1].strip()
    session = await db.user_sessions.find_one({"session_token": token}, {"_id": 0})
    if not session:
        raise HTTPException(status_code=401, detail="جلسة غير صالحة")
    expires_at = to_aware(session["expires_at"])
    if expires_at < utcnow():
        await db.user_sessions.delete_one({"session_token": token})
        raise HTTPException(status_code=401, detail="انتهت صلاحية الجلسة")
    user = await db.users.find_one({"user_id": session["user_id"]}, {"_id": 0})
    if not user:
        raise HTTPException(status_code=401, detail="المستخدم غير موجود")
    return user


@app.on_event("startup")
async def startup_event():
    await db.users.create_index("email", unique=True)
    await db.users.create_index("user_id", unique=True)
    await db.user_sessions.create_index("session_token", unique=True)
    await db.user_sessions.create_index("user_id")
    await db.user_sessions.create_index("expires_at", expireAfterSeconds=0)
    await db.questions.create_index([("category", 1), ("difficulty", 1)])
    await db.scores.create_index([("score", -1)])

    count = await db.questions.count_documents({})
    if count == 0:
        docs = get_seed_documents()
        if docs:
            await db.questions.insert_many(docs)
            logger.info("Seeded %d questions", len(docs))
    else:
        logger.info("Questions already seeded: %d", count)


@app.on_event("shutdown")
async def shutdown_event():
    client.close()


@api_router.get("/")
async def root():
    return {"service": "quiz-game-ar", "status": "ok"}


@api_router.post("/auth/session")
async def create_session(payload: SessionInput):
    sid = payload.session_token.strip()
    if not sid:
        raise HTTPException(status_code=400, detail="رمز الجلسة مطلوب")

    async with httpx.AsyncClient(timeout=15.0) as http:
        resp = await http.get(
            "https://demobackend.emergentagent.com/auth/v1/env/oauth/session-data",
            headers={"X-Session-ID": sid},
        )
    if resp.status_code != 200:
        logger.warning("Emergent session lookup failed: %s %s", resp.status_code, resp.text)
        raise HTTPException(status_code=401, detail="فشل التحقق من الجلسة")

    data = resp.json()
    email = data.get("email")
    name = data.get("name") or email
    picture = data.get("picture")
    session_token = data.get("session_token")

    if not email or not session_token:
        raise HTTPException(status_code=400, detail="بيانات الجلسة غير مكتملة")

    existing = await db.users.find_one({"email": email}, {"_id": 0})
    if existing:
        user_id = existing["user_id"]
        await db.users.update_one(
            {"user_id": user_id},
            {"$set": {"name": name, "picture": picture, "last_login": utcnow()}},
        )
    else:
        user_id = f"user_{uuid.uuid4().hex[:12]}"
        await db.users.insert_one({
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
            "total_score": 0,
            "games_played": 0,
            "created_at": utcnow(),
            "last_login": utcnow(),
        })

    expires_at = utcnow() + timedelta(days=7)
    await db.user_sessions.update_one(
        {"session_token": session_token},
        {"$set": {
            "session_token": session_token,
            "user_id": user_id,
            "expires_at": expires_at,
            "created_at": utcnow(),
        }},
        upsert=True,
    )

    return {
        "session_token": session_token,
        "user": {
            "user_id": user_id,
            "email": email,
            "name": name,
            "picture": picture,
        },
    }


@api_router.get("/auth/me", response_model=UserOut)
async def auth_me(authorization: Optional[str] = Header(default=None)):
    user = await get_current_user(authorization)
    return UserOut(
        user_id=user["user_id"],
        email=user["email"],
        name=user.get("name", ""),
        picture=user.get("picture"),
        total_score=user.get("total_score", 0),
        games_played=user.get("games_played", 0),
    )


@api_router.post("/auth/logout")
async def logout(authorization: Optional[str] = Header(default=None)):
    if not authorization or not authorization.lower().startswith("bearer "):
        return {"ok": True}
    token = authorization.split(" ", 1)[1].strip()
    await db.user_sessions.delete_one({"session_token": token})
    return {"ok": True}


@api_router.get("/categories", response_model=List[CategoryOut])
async def list_categories():
    return [CategoryOut(**c) for c in CATEGORIES]


@api_router.get("/difficulties", response_model=List[DifficultyOut])
async def list_difficulties():
    return [DifficultyOut(**d) for d in DIFFICULTIES]


@api_router.get("/about")
async def about():
    return {
        "title": "من نحن",
        "body": (
            "لعبة ثقافة وألغاز عربية تهدف إلى نشر المعرفة وتحدي العقول "
            "بأسلوب ترفيهي مبتكر."
        ),
        "developer": "المبرمج محمد عبدالرحمن",
        "version": "1.0.0",
    }


@api_router.get("/quiz/start", response_model=QuizStartOut)
async def quiz_start(category: str, difficulty: str, limit: int = 10):
    docs = await db.questions.find(
        {"category": category, "difficulty": difficulty},
        {"_id": 0},
    ).to_list(500)
    if not docs:
        raise HTTPException(status_code=404, detail="لا توجد أسئلة لهذه الفئة")
    random.shuffle(docs)
    picked = docs[:limit]
    questions = [
        QuestionPublic(
            id=d["id"],
            question=d["question"],
            options=d["options"],
            category=d["category"],
            difficulty=d["difficulty"],
        )
        for d in picked
    ]
    correct_map = {d["id"]: d["correct_index"] for d in picked}
    return QuizStartOut(questions=questions, correct_map=correct_map)


@api_router.post("/quiz/submit", response_model=ScoreOut)
async def submit_score(
    payload: SubmitScoreIn,
    authorization: Optional[str] = Header(default=None),
):
    user = await get_current_user(authorization)
    score_id = str(uuid.uuid4())
    created_at = utcnow()
    await db.scores.insert_one({
        "id": score_id,
        "user_id": user["user_id"],
        "user_name": user.get("name", ""),
        "user_picture": user.get("picture"),
        "category": payload.category,
        "difficulty": payload.difficulty,
        "score": payload.score,
        "correct_count": payload.correct_count,
        "total_questions": payload.total_questions,
        "created_at": created_at,
    })
    await db.users.update_one(
        {"user_id": user["user_id"]},
        {"$inc": {"total_score": payload.score, "games_played": 1}},
    )
    return ScoreOut(
        id=score_id,
        user_id=user["user_id"],
        user_name=user.get("name", ""),
        user_picture=user.get("picture"),
        category=payload.category,
        difficulty=payload.difficulty,
        score=payload.score,
        correct_count=payload.correct_count,
        total_questions=payload.total_questions,
        created_at=created_at.isoformat(),
    )


@api_router.get("/leaderboard")
async def leaderboard(limit: int = 20):
    users = await db.users.find(
        {"games_played": {"$gt": 0}},
        {"_id": 0, "user_id": 1, "name": 1, "picture": 1, "total_score": 1, "games_played": 1},
    ).sort("total_score", -1).limit(limit).to_list(limit)
    return {"items": users}


@api_router.get("/scores/me")
async def my_scores(
    authorization: Optional[str] = Header(default=None),
    limit: int = 20,
):
    user = await get_current_user(authorization)
    docs = await db.scores.find(
        {"user_id": user["user_id"]},
        {"_id": 0},
    ).sort("created_at", -1).limit(limit).to_list(limit)
    for d in docs:
        if isinstance(d.get("created_at"), datetime):
            d["created_at"] = d["created_at"].isoformat()
    return {"items": docs}


def _extract_json_array(text: str) -> list:
    match = re.search(r"\[\s*\{.*\}\s*\]", text, re.DOTALL)
    if not match:
        raise ValueError("No JSON array found in model output")
    return json.loads(match.group(0))


@api_router.post("/quiz/ai-generate", response_model=QuizStartOut)
async def ai_generate(
    payload: AIQuestionsIn,
    authorization: Optional[str] = Header(default=None),
):
    await get_current_user(authorization)

    if not EMERGENT_LLM_KEY:
        raise HTTPException(status_code=503, detail="مفتاح الذكاء الاصطناعي غير مفعّل")

    count = max(5, min(payload.count, 15))

    try:
        from emergentintegrations.llm.chat import LlmChat, UserMessage  # type: ignore
    except Exception as e:
        logger.exception("emergentintegrations import failed")
        raise HTTPException(status_code=500, detail=f"تعذر تحميل مكتبة الذكاء الاصطناعي: {e}")

    system_message = (
        "أنت مولّد أسئلة ثقافية عامة باللغة العربية الفصحى للعبة معرفة. "
        "أعد فقط مصفوفة JSON صالحة بلا أي شرح إضافي وبلا علامات Markdown. "
        "كل عنصر يحوي الحقول: question (نص السؤال)، options (مصفوفة من 4 خيارات نصية فريدة)، "
        "correct_index (رقم صحيح من 0 إلى 3 يشير لفهرس الإجابة الصحيحة)، "
        "category (واحدة من: general, history, science, sports, arts)، "
        "difficulty (واحدة من: easy, medium, hard). تأكد أن الإجابة الصحيحة موجودة فعلاً في options."
    )

    user_prompt = (
        f"ولّد لي {count} أسئلة متنوعة الصعوبة والفئة كمصفوفة JSON فقط. "
        "تجنب الأسئلة الحساسة أو الدينية الخلافية أو السياسية الراهنة."
    )

    session_id = f"ai-quiz-{uuid.uuid4().hex[:10]}"
    chat = LlmChat(
        api_key=EMERGENT_LLM_KEY,
        session_id=session_id,
        system_message=system_message,
    ).with_model("anthropic", "claude-sonnet-4-5-20250929")

    try:
        response_text = await chat.send_message(UserMessage(text=user_prompt))
    except Exception as e:
        logger.exception("AI call failed")
        raise HTTPException(status_code=502, detail=f"فشل توليد الأسئلة: {e}")

    raw_text = response_text if isinstance(response_text, str) else str(response_text)

    try:
        items = _extract_json_array(raw_text)
    except Exception as e:
        logger.error("Failed parsing AI JSON: %s", raw_text[:400])
        raise HTTPException(status_code=502, detail=f"تنسيق الأسئلة غير صالح: {e}")

    questions: List[QuestionPublic] = []
    correct_map: dict = {}
    for item in items[:count]:
        try:
            q_text = str(item["question"]).strip()
            options = [str(o).strip() for o in item["options"]][:4]
            if len(options) != 4:
                continue
            correct_index = int(item["correct_index"])
            if correct_index < 0 or correct_index > 3:
                continue
            cat = str(item.get("category", "general"))
            diff = str(item.get("difficulty", "medium"))
            qid = str(uuid.uuid4())
            questions.append(QuestionPublic(
                id=qid, question=q_text, options=options,
                category=cat, difficulty=diff,
            ))
            correct_map[qid] = correct_index
        except (KeyError, ValueError, TypeError):
            continue

    if not questions:
        raise HTTPException(status_code=502, detail="لم يتم توليد أسئلة صالحة")

    return QuizStartOut(questions=questions, correct_map=correct_map)


app.include_router(api_router)

app.add_middleware(
    CORSMiddleware,
    allow_credentials=True,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)
