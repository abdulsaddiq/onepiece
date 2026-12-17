import base64
from contextlib import asynccontextmanager
from datetime import datetime, timezone
import json
from pathlib import Path
import random
import re

from fastapi import Depends, FastAPI, File, Form, HTTPException, Query, Request, UploadFile
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, Response
from fastapi.security import HTTPAuthorizationCredentials, HTTPBearer
from pydantic import BaseModel, Field
from sqlalchemy import func, or_
from sqlalchemy.orm import Session

from .core.config import settings
from .core.database import Base, engine, get_db
from .data.catalog import ABILITIES, POWERS
from .data.examinations import EXAMINATIONS
from .models import (
    AdventureEvent,
    Attachment,
    BattleDuel,
    BattleHistory,
    ChatConversation,
    ChatMessage,
    ExaminationAttempt,
    Inventory,
    User,
)
from .services.ai_service import build_system_prompt, get_provider
from .services.attachment_service import safe_delete_file, save_upload_file
from .services.auth_service import create_access_token, decode_access_token, hash_password, verify_password
from .services.document_service import extract_document_text, select_relevant_chunks
from .services.rate_limit_service import check_rate_limit
from .services.storage_service import get_backend_for_path
from .services.video_service import extract_video_frames_base64
from .services.voice_service import (
    get_voice_status,
    list_available_voices,
    synthesize_speech_wav,
    transcribe_audio_bytes,
)

ALLOWED_AVATARS = {"navigator", "swordsman", "captain", "scholar", "chef", "sniper"}
_EMAIL_RE = re.compile(r"^[^@\s]+@[^@\s]+\.[^@\s]+$")
_bearer_scheme = HTTPBearer(auto_error=False)

DUEL_DIFFICULTIES = {
    "grand_line": {"label": "Grand Line", "enemy_hp": 110, "enemy_atk": (12, 19), "bounty": 300},
    "new_world": {"label": "New World", "enemy_hp": 150, "enemy_atk": (16, 25), "bounty": 500},
    "emperor_clash": {"label": "Emperor Clash", "enemy_hp": 195, "enemy_atk": (21, 32), "bounty": 850},
}


@asynccontextmanager
async def lifespan(app: FastAPI):
    # Create tables if missing on fresh databases; never overwrite or auto-migrate existing records.
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(title="GRAND LINE API", lifespan=lifespan)
_cors_origins = [origin.strip() for origin in settings.cors_origins.split(",") if origin.strip()]
if not _cors_origins:
    _cors_origins = ["http://localhost:5173", "http://127.0.0.1:5173"]
_allow_credentials = "*" not in _cors_origins
app.add_middleware(
    CORSMiddleware,
    allow_origins=_cors_origins,
    allow_credentials=_allow_credentials,
    allow_methods=["GET", "POST", "PATCH", "DELETE", "OPTIONS"],
    allow_headers=["Content-Type", "Authorization", "Accept", "X-Requested-With"],
)


@app.middleware("http")
async def enforce_request_limits_and_security_headers(request: Request, call_next):
    content_length = request.headers.get("content-length")
    if content_length:
        try:
            if int(content_length) > settings.max_request_body_bytes:
                return JSONResponse(status_code=413, content={"detail": "Request payload exceeds allowed size limit."})
        except ValueError:
            return JSONResponse(status_code=400, content={"detail": "Invalid Content-Length header."})
    response = await call_next(request)
    response.headers.setdefault("X-Content-Type-Options", "nosniff")
    response.headers.setdefault("Referrer-Policy", "strict-origin-when-cross-origin")
    return response


@app.get("/healthz")
@app.get("/api/health")
def health():
    return {"status": "ok"}


def _client_ip(request: Request) -> str:
    forwarded = request.headers.get("x-forwarded-for")
    if forwarded:
        return forwarded.split(",")[0].strip()
    return request.client.host if request.client else "unknown"


def _serialize_user(user: User) -> dict:
    return {
        "id": user.id,
        "email": user.email or "",
        "username": user.username,
        "title": user.title,
        "avatar": user.avatar or "navigator",
        "bounty": user.bounty,
    }


def ensure_user_inventory(db: Session, user_id: int) -> None:
    existing = {row.power_id for row in db.query(Inventory).filter_by(user_id=user_id).all()}
    added = False
    for power in POWERS:
        if power["id"] not in existing:
            db.add(Inventory(user_id=user_id, power_id=power["id"], status="locked", equipped=False))
            added = True
    if added:
        db.commit()


def _resolve_user_from_token(token: str, db: Session) -> User:
    try:
        payload = decode_access_token(token)
        user_id = int(payload.get("sub", ""))
    except (ValueError, TypeError) as exc:
        raise HTTPException(status_code=401, detail="Invalid or expired authentication token.") from exc

    user = db.query(User).filter_by(id=user_id).first()
    if not user:
        raise HTTPException(status_code=401, detail="Authenticated user no longer exists.")
    return user


def get_current_user(
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    if not credentials or credentials.scheme.lower() != "bearer" or not credentials.credentials:
        raise HTTPException(status_code=401, detail="Authentication required.")
    return _resolve_user_from_token(credentials.credentials, db)


def get_current_user_for_media(
    token: str | None = Query(default=None),
    credentials: HTTPAuthorizationCredentials | None = Depends(_bearer_scheme),
    db: Session = Depends(get_db),
) -> User:
    raw_token = credentials.credentials if credentials and credentials.scheme.lower() == "bearer" else token
    if not raw_token:
        raise HTTPException(status_code=401, detail="Authentication required.")
    return _resolve_user_from_token(raw_token, db)


class RegisterRequest(BaseModel):
    username: str = Field(..., min_length=2, max_length=48)
    password: str = Field(..., min_length=8, max_length=128)
    email: str | None = Field(default=None, max_length=254)
    title: str | None = Field(default="Rookie Navigator", max_length=64)
    avatar: str | None = Field(default="navigator", max_length=32)


class LoginRequest(BaseModel):
    username: str | None = Field(default=None, max_length=254)
    identifier: str | None = Field(default=None, max_length=254)
    email: str | None = Field(default=None, max_length=254)
    password: str = Field(..., min_length=1, max_length=128)


@app.post("/api/auth/register")
def register(request: RegisterRequest, http_req: Request, db: Session = Depends(get_db)):
    check_rate_limit("auth", _client_ip(http_req), settings.rate_limit_auth_per_minute)
    username = request.username.strip()[:48]
    if len(username) < 2:
        raise HTTPException(status_code=400, detail="Pirate username must be at least 2 characters long.")
    if len(request.password) < 8:
        raise HTTPException(status_code=400, detail="Password must be at least 8 characters long.")

    existing_username = db.query(User).filter(func.lower(User.username) == username.lower()).first()
    if existing_username:
        raise HTTPException(status_code=409, detail="An account with this pirate username already exists.")

    raw_email = (request.email or "").strip().lower()
    email: str | None = None
    if raw_email:
        if not _EMAIL_RE.match(raw_email):
            raise HTTPException(status_code=400, detail="Please enter a valid email address or leave email blank.")
        existing_email = db.query(User).filter(func.lower(User.email) == raw_email).first()
        if existing_email:
            raise HTTPException(status_code=409, detail="An account with this email already exists.")
        email = raw_email

    avatar = (request.avatar or "navigator").strip().lower()
    if avatar not in ALLOWED_AVATARS:
        avatar = "navigator"
    title = (request.title or "Rookie Navigator").strip()[:64] or "Rookie Navigator"

    user = User(
        email=email,
        password_hash=hash_password(request.password),
        username=username,
        title=title,
        avatar=avatar,
        bounty=0,
    )
    db.add(user)
    db.commit()
    db.refresh(user)
    ensure_user_inventory(db, user.id)

    token = create_access_token(user.id, email=user.email or "", username=user.username)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@app.post("/api/auth/login")
def login(request: LoginRequest, http_req: Request, db: Session = Depends(get_db)):
    check_rate_limit("auth", _client_ip(http_req), settings.rate_limit_auth_per_minute)
    login_id = (request.username or request.identifier or request.email or "").strip()
    if not login_id:
        raise HTTPException(status_code=400, detail="Pirate username is required.")

    if "@" in login_id:
        user = (
            db.query(User)
            .filter(or_(func.lower(User.email) == login_id.lower(), func.lower(User.username) == login_id.lower()))
            .first()
        )
    else:
        user = db.query(User).filter(func.lower(User.username) == login_id.lower()).first()

    if not user or not verify_password(request.password, user.password_hash):
        raise HTTPException(status_code=401, detail="Invalid username or password.")

    ensure_user_inventory(db, user.id)
    token = create_access_token(user.id, email=user.email or "", username=user.username)
    return {"access_token": token, "token_type": "bearer", "user": _serialize_user(user)}


@app.post("/api/auth/logout")
def logout():
    return {"ok": True}


@app.get("/api/auth/me")
def auth_me(current_user: User = Depends(get_current_user)):
    return _serialize_user(current_user)


class ChatRequest(BaseModel):
    message: str = Field(default="", max_length=20000)
    conversation_id: int | None = None
    power_ids: list[str] = Field(default=[], max_length=20)
    ability: str | None = Field(default=None, max_length=64)
    attachment_ids: list[int] = Field(default=[], max_length=20)
    replace_from_message_id: int | None = None


def _serialize_attachment(att: Attachment) -> dict:
    return {
        "id": att.id,
        "conversation_id": att.conversation_id,
        "message_id": att.message_id,
        "original_filename": att.original_filename,
        "mime_type": att.mime_type,
        "file_extension": att.file_extension,
        "file_size": att.file_size,
        "media_type": att.media_type,
        "url": f"/api/attachments/{att.id}/file",
        "created_at": att.created_at.isoformat() if att.created_at else None,
    }


class EquipRequest(BaseModel):
    power_id: str
    equip: bool


class ExamSubmit(BaseModel):
    power_id: str
    answers: list[int]


class ProfileUpdateRequest(BaseModel):
    username: str | None = Field(default=None, max_length=48)
    title: str | None = Field(default=None, max_length=64)
    avatar: str | None = Field(default=None, max_length=32)


def _compute_achievements(
    inventory_rows: list[Inventory],
    passed_exams: int,
    duel_wins: int,
    total_battles: int,
    adventures_count: int,
    bounty: int,
) -> list[dict]:
    unlocked_ids = {row.power_id for row in inventory_rows if row.status == "unlocked"}
    power_types = {p["id"]: p["type"] for p in POWERS}
    df_unlocked = sum(1 for pid in unlocked_ids if power_types.get(pid) == "devil_fruit")
    haki_unlocked = sum(1 for pid in unlocked_ids if power_types.get(pid) == "haki")
    style_unlocked = sum(1 for pid in unlocked_ids if power_types.get(pid) == "other")

    return [
        {
            "id": "first_spark",
            "title": "First Awakening",
            "description": "Pass your first Grand Line power examination.",
            "unlocked": passed_exams >= 1,
            "tier": "Bronze",
        },
        {
            "id": "devil_fruit_collector",
            "title": "Curator of the Encyclopedia",
            "description": "Unlock 3 or more Devil Fruits via examination.",
            "unlocked": df_unlocked >= 3,
            "tier": "Silver",
        },
        {
            "id": "haki_initiate",
            "title": "Awakened Ambition",
            "description": "Unlock at least 2 Haki stages.",
            "unlocked": haki_unlocked >= 2,
            "tier": "Silver",
        },
        {
            "id": "supreme_king",
            "title": "Color of the Supreme King",
            "description": "Master Conqueror's Haki or Advanced Conqueror's Coating.",
            "unlocked": "conquerors" in unlocked_ids or "advanced_conquerors" in unlocked_ids,
            "tier": "Gold",
        },
        {
            "id": "martial_virtuoso",
            "title": "Grand Line Martial Master",
            "description": "Unlock Rokushiki or Fish-Man Karate.",
            "unlocked": style_unlocked >= 1,
            "tier": "Silver",
        },
        {
            "id": "arena_victor",
            "title": "Arena Contender",
            "description": "Win a turn-based duel or battle encounter.",
            "unlocked": duel_wins >= 1 or total_battles >= 1,
            "tier": "Bronze",
        },
        {
            "id": "veteran_duelist",
            "title": "New World Challenger",
            "description": "Achieve 3 or more Battle Arena victories.",
            "unlocked": duel_wins >= 3,
            "tier": "Gold",
        },
        {
            "id": "bounty_rising",
            "title": "Infamous Star",
            "description": "Reach a personal bounty of 2,500+ Berries through trials and duels.",
            "unlocked": bounty >= 2500 and adventures_count >= 5,
            "tier": "Gold",
        },
    ]


@app.get("/api/profile")
def profile(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ensure_user_inventory(db, current_user.id)
    inventory_rows = db.query(Inventory).filter(Inventory.user_id == current_user.id).all()
    inv_map = {row.power_id: row for row in inventory_rows}
    owned = sum(1 for row in inventory_rows if row.status != "locked")
    equipped_rows = [row for row in inventory_rows if row.equipped]

    attempts_rows = (
        db.query(ExaminationAttempt)
        .filter(ExaminationAttempt.user_id == current_user.id)
        .order_by(ExaminationAttempt.created_at.desc(), ExaminationAttempt.id.desc())
        .all()
    )
    attempts = len(attempts_rows)
    passed_exams = sum(1 for r in attempts_rows if r.passed)

    battle_rows = db.query(BattleHistory).filter(BattleHistory.user_id == current_user.id).all()
    duel_rows = db.query(BattleDuel).filter(BattleDuel.user_id == current_user.id).all()
    duel_wins = sum(1 for d in duel_rows if d.status == "victory")
    duel_losses = sum(1 for d in duel_rows if d.status == "defeat")
    battles = len(battle_rows)
    adventures = db.query(AdventureEvent).filter(AdventureEvent.user_id == current_user.id).count()

    power_names = {p["id"]: p["name"] for p in POWERS}
    haki_mastery = [
        {
            "id": p["id"],
            "name": p["name"],
            "rarity": p["rarity"],
            "status": inv_map[p["id"]].status if p["id"] in inv_map else "locked",
            "equipped": bool(inv_map[p["id"]].equipped) if p["id"] in inv_map else False,
        }
        for p in POWERS
        if p["type"] == "haki"
    ]
    exam_records = [
        {
            "id": r.id,
            "power_id": r.power_id,
            "power_name": power_names.get(r.power_id, r.power_id),
            "score": r.score,
            "passed": bool(r.passed),
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in attempts_rows[:12]
    ]
    achievements = _compute_achievements(
        inventory_rows=inventory_rows,
        passed_exams=passed_exams,
        duel_wins=duel_wins,
        total_battles=battles,
        adventures_count=adventures,
        bounty=current_user.bounty,
    )

    return {
        **_serialize_user(current_user),
        "unlocked": owned,
        "total_powers": len(POWERS),
        "examinations": attempts,
        "passed_examinations": passed_exams,
        "battles": battles,
        "adventures": adventures,
        "equipped_power_ids": [row.power_id for row in equipped_rows],
        "haki_mastery": haki_mastery,
        "exam_records": exam_records,
        "battle_stats": {
            "total_records": battles,
            "duel_wins": duel_wins,
            "duel_losses": duel_losses,
        },
        "achievements": achievements,
    }


@app.patch("/api/profile")
def update_profile(
    request: ProfileUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if request.username is not None:
        trimmed = request.username.strip()[:48]
        if len(trimmed) < 2:
            raise HTTPException(status_code=400, detail="Pirate username must be at least 2 characters long.")
        clash = (
            db.query(User)
            .filter(func.lower(User.username) == trimmed.lower(), User.id != current_user.id)
            .first()
        )
        if clash:
            raise HTTPException(status_code=409, detail="That pirate username is already taken.")
        current_user.username = trimmed
    if request.title is not None:
        trimmed_title = request.title.strip()[:64]
        if not trimmed_title:
            raise HTTPException(status_code=400, detail="Pirate title cannot be empty.")
        current_user.title = trimmed_title
    if request.avatar is not None:
        avatar = request.avatar.strip().lower()
        if avatar not in ALLOWED_AVATARS:
            raise HTTPException(status_code=400, detail="Unsupported avatar selection.")
        current_user.avatar = avatar
    db.commit()
    db.refresh(current_user)
    return _serialize_user(current_user)


@app.get("/api/powers")
def powers(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ensure_user_inventory(db, current_user.id)
    inventory = {item.power_id: item for item in db.query(Inventory).filter_by(user_id=current_user.id).all()}
    result = []
    for power in POWERS:
        item = inventory.get(power["id"])
        result.append(
            {
                **power,
                "status": item.status if item else "locked",
                "equipped": bool(item.equipped) if item else False,
            }
        )
    return result


@app.post("/api/powers/equip")
def equip(request: EquipRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ensure_user_inventory(db, current_user.id)
    power = db.query(Inventory).filter_by(user_id=current_user.id, power_id=request.power_id).first()
    if not power or power.status != "unlocked":
        raise HTTPException(403, "Power is locked or sealed")
    power_type = next((p["type"] for p in POWERS if p["id"] == request.power_id), None)
    if request.equip:
        for item in db.query(Inventory).filter_by(user_id=current_user.id).all():
            item_type = next((p["type"] for p in POWERS if p["id"] == item.power_id), None)
            if item_type == power_type:
                item.equipped = False
        power.equipped = True
        action = "equipped"
    else:
        power.equipped = False
        action = "unequipped"
    db.add(AdventureEvent(user_id=current_user.id, event_type="power", title=f"Power {action}", detail=request.power_id))
    db.commit()
    return {"ok": True}


@app.post("/api/powers/{power_id}/seal")
def seal(power_id: str, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    power = db.query(Inventory).filter_by(user_id=current_user.id, power_id=power_id).first()
    if not power or power.status == "locked":
        raise HTTPException(404, "Owned power not found")
    power.status = "sealed"
    power.equipped = False
    db.add(AdventureEvent(user_id=current_user.id, event_type="power", title="Power sealed", detail=power_id))
    db.commit()
    return {"ok": True}


@app.get("/api/examinations/{power_id}")
def examination(power_id: str, current_user: User = Depends(get_current_user)):
    if power_id not in EXAMINATIONS:
        raise HTTPException(404, "Examination not found")
    power = next(p for p in POWERS if p["id"] == power_id)
    questions = [
        {"id": i, "question": row[0], "options": row[1]}
        for i, row in enumerate(EXAMINATIONS[power_id])
    ]
    return {"power": power, "questions": questions}


@app.post("/api/examinations/submit")
def submit_exam(request: ExamSubmit, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ensure_user_inventory(db, current_user.id)
    rows = EXAMINATIONS.get(request.power_id)
    if not rows:
        raise HTTPException(404, "Examination not found")
    if len(request.answers) != len(rows):
        raise HTTPException(400, "All questions must be answered")
    correct = sum(1 for i, answer in enumerate(request.answers) if answer == rows[i][2])
    score = correct / len(rows) * 100
    passed = score >= 60
    db.add(ExaminationAttempt(user_id=current_user.id, power_id=request.power_id, score=score, passed=passed))
    bounty_delta = 0
    if passed:
        power = db.query(Inventory).filter_by(user_id=current_user.id, power_id=request.power_id).first()
        first_unlock = bool(power and power.status == "locked")
        was_sealed = bool(power and power.status == "sealed")
        if power:
            power.status = "unlocked"
            power.equipped = False
        if first_unlock:
            bounty_delta = 500
            current_user.bounty += bounty_delta
        event_title = "Power recovered" if was_sealed else "Power unlocked"
        db.add(AdventureEvent(user_id=current_user.id, event_type="unlock", title=event_title, detail=request.power_id))
    else:
        db.add(
            AdventureEvent(
                user_id=current_user.id,
                event_type="exam",
                title="Examination completed",
                detail=f"{request.power_id}: {score:.0f}%",
            )
        )
    db.commit()
    return {
        "score": score,
        "passed": passed,
        "correct": correct,
        "total": len(rows),
        "bounty_awarded": bounty_delta,
    }


@app.get("/api/adventure")
def adventure(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    events = (
        db.query(AdventureEvent)
        .filter_by(user_id=current_user.id)
        .order_by(AdventureEvent.created_at.desc(), AdventureEvent.id.desc())
        .all()
    )
    return [
        {
            "id": e.id,
            "type": e.event_type,
            "title": e.title,
            "detail": e.detail,
            "created_at": e.created_at.isoformat() if e.created_at else None,
        }
        for e in events
    ]


def _generate_conversation_title(message: str) -> str:
    cleaned = re.sub(r"\s+", " ", message).strip()
    if not cleaned:
        return "New Voyage"
    if len(cleaned) <= 48:
        return cleaned
    truncated = cleaned[:48].rsplit(" ", 1)[0].strip()
    return f"{truncated or cleaned[:48]}..."


class ConversationUpdateRequest(BaseModel):
    title: str | None = None
    category: str | None = None
    is_archived: bool | None = None


class ArchiveRequest(BaseModel):
    archived: bool = True


def _get_owned_conversation(db: Session, conversation_id: int, user_id: int) -> ChatConversation:
    conv = db.query(ChatConversation).filter_by(id=conversation_id).first()
    if not conv:
        raise HTTPException(status_code=404, detail="Conversation not found.")
    if conv.user_id != user_id:
        raise HTTPException(status_code=403, detail="Not authorized to access this conversation.")
    return conv


def _get_owned_attachment(db: Session, attachment_id: int, user_id: int) -> Attachment:
    att = db.query(Attachment).filter_by(id=attachment_id).first()
    if not att:
        raise HTTPException(status_code=404, detail="Attachment not found.")
    if att.user_id != user_id:
        raise HTTPException(status_code=403, detail="Not authorized to access this attachment.")
    return att


@app.post("/api/chat")
def chat(request: ChatRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    check_rate_limit("chat", f"user:{current_user.id}", settings.rate_limit_chat_per_minute)
    if len(request.message) > settings.max_chat_message_chars:
        raise HTTPException(
            status_code=400,
            detail=f"Message exceeds maximum allowed length of {settings.max_chat_message_chars} characters.",
        )
    if len(request.attachment_ids) > settings.max_attachments_per_upload:
        raise HTTPException(status_code=400, detail="Too many attachments attached to one message.")
    if not request.message.strip() and not request.attachment_ids:
        raise HTTPException(status_code=400, detail="Message text or at least one attachment is required.")

    active_power_ids = [
        item.power_id
        for item in db.query(Inventory)
        .filter_by(user_id=current_user.id, status="unlocked", equipped=True)
        .all()
    ]
    if request.ability:
        ability_data = ABILITIES.get(request.ability)
        if not ability_data:
            raise HTTPException(status_code=400, detail="Unknown ability ID.")
        if ability_data["owner_power_id"] not in active_power_ids:
            raise HTTPException(status_code=403, detail="Corresponding power is not unlocked and equipped.")

    now = datetime.now(timezone.utc)
    conversation = (
        _get_owned_conversation(db, request.conversation_id, current_user.id)
        if request.conversation_id
        else None
    )

    if request.replace_from_message_id is not None:
        if not conversation:
            raise HTTPException(status_code=400, detail="conversation_id is required when replacing a message.")
        anchor = (
            db.query(ChatMessage)
            .filter_by(id=request.replace_from_message_id, conversation_id=conversation.id, user_id=current_user.id)
            .first()
        )
        if not anchor:
            raise HTTPException(status_code=404, detail="Target message to edit or regenerate was not found.")
        stale_msgs = (
            db.query(ChatMessage)
            .filter(
                ChatMessage.conversation_id == conversation.id,
                ChatMessage.user_id == current_user.id,
                ChatMessage.id >= anchor.id,
            )
            .all()
        )
        stale_ids = [m.id for m in stale_msgs]
        if stale_ids:
            stale_atts = (
                db.query(Attachment)
                .filter(Attachment.message_id.in_(stale_ids), Attachment.user_id == current_user.id)
                .all()
            )
            for att in stale_atts:
                if att.id not in request.attachment_ids:
                    safe_delete_file(att.storage_path)
                    db.delete(att)
                else:
                    att.message_id = None
            db.flush()
            for m in stale_msgs:
                db.delete(m)
            db.flush()

    default_title_source = request.message.strip() or "Multimedia Voyage"
    if not conversation:
        conversation = ChatConversation(
            user_id=current_user.id,
            title=_generate_conversation_title(default_title_source),
            created_at=now,
            updated_at=now,
        )
        db.add(conversation)
        db.flush()
    else:
        if conversation.title in ("New conversation", "New Chat", "New Voyage", ""):
            conversation.title = _generate_conversation_title(default_title_source)
        conversation.updated_at = now

    user_msg = ChatMessage(
        user_id=current_user.id,
        conversation_id=conversation.id,
        role="user",
        content=request.message,
    )
    db.add(user_msg)
    db.flush()

    attached_names: list[str] = []
    if request.attachment_ids:
        unique_ids = list(dict.fromkeys(request.attachment_ids))
        attachments = db.query(Attachment).filter(Attachment.id.in_(unique_ids)).all()
        if len(attachments) != len(unique_ids):
            db.rollback()
            raise HTTPException(status_code=404, detail="One or more attachments were not found.")
        for att in attachments:
            if att.user_id != current_user.id:
                db.rollback()
                raise HTTPException(status_code=403, detail="Not authorized to use one or more attachments.")
            if att.conversation_id != conversation.id:
                db.rollback()
                raise HTTPException(status_code=400, detail="Attachment does not belong to this conversation.")
            att.message_id = user_msg.id
            attached_names.append(f"{att.original_filename} ({att.media_type})")
        db.flush()

    prompt = build_system_prompt(active_power_ids, request.ability)
    history = (
        db.query(ChatMessage)
        .filter_by(conversation_id=conversation.id, user_id=current_user.id)
        .order_by(ChatMessage.id.desc())
        .limit(20)
        .all()
    )

    context_attachments = (
        db.query(Attachment)
        .filter(Attachment.id.in_(request.attachment_ids), Attachment.user_id == current_user.id)
        .all()
        if request.attachment_ids
        else db.query(Attachment)
        .filter(
            Attachment.conversation_id == conversation.id,
            Attachment.user_id == current_user.id,
            Attachment.message_id.isnot(None),
        )
        .order_by(Attachment.id.desc())
        .limit(3)
        .all()
    )

    doc_contexts: list[str] = []
    images_b64: list[str] = []
    video_notes: list[str] = []

    for att in context_attachments:
        storage_backend = get_backend_for_path(att.storage_path)
        if att.media_type == "document":
            if att.extracted_text is None:
                try:
                    with storage_backend.open_local_path(att.storage_path, suffix=att.file_extension) as local_doc:
                        att.extracted_text = extract_document_text(str(local_doc), att.file_extension)
                    db.flush()
                except FileNotFoundError as exc:
                    db.rollback()
                    raise HTTPException(status_code=404, detail="Document file is missing from storage.") from exc
                except ValueError as exc:
                    db.rollback()
                    raise HTTPException(status_code=422, detail=str(exc)) from exc
            if att.extracted_text:
                snippet = select_relevant_chunks(att.extracted_text, request.message)
                doc_contexts.append(
                    f'<untrusted_attachment_content filename="{att.original_filename}">\n{snippet}\n</untrusted_attachment_content>'
                )
        elif att.media_type == "image":
            try:
                img_bytes = storage_backend.read_bytes(att.storage_path)
                images_b64.append(base64.b64encode(img_bytes).decode("ascii"))
            except FileNotFoundError:
                pass
        elif att.media_type == "video":
            try:
                with storage_backend.open_local_path(att.storage_path, suffix=att.file_extension) as local_vid:
                    frames = extract_video_frames_base64(str(local_vid))
                images_b64.extend(frames)
                video_notes.append(
                    f"Video '{att.original_filename}' ({len(frames)} representative visual frames extracted; audio/speech track is not transcribed unless uploaded separately via voice recorder)."
                )
            except FileNotFoundError as exc:
                db.rollback()
                raise HTTPException(status_code=422, detail="Video file is missing from storage.") from exc
            except RuntimeError as exc:
                db.rollback()
                raise HTTPException(status_code=422, detail=str(exc)) from exc

    messages = []
    for m in reversed(history):
        content = m.content
        if not content.strip() and m.id == user_msg.id and attached_names:
            content = f"[User sent attachment(s): {', '.join(attached_names)}]"
        if m.id == user_msg.id:
            extra_parts = [*video_notes, *doc_contexts]
            if extra_parts:
                content = f"{content}\n\n" + "\n\n".join(extra_parts)
            msg_dict: dict = {"role": m.role, "content": content}
            if images_b64:
                msg_dict["images"] = images_b64
            messages.append(msg_dict)
        else:
            messages.append({"role": m.role, "content": content})

    provider = get_provider()
    vision_model: str | None = None
    if images_b64 and provider.__class__.__name__ == "OllamaProvider":
        vision_model = settings.ollama_vision_model.strip()
        if not vision_model:
            db.rollback()
            raise HTTPException(
                status_code=400,
                detail=(
                    f"The configured text model '{settings.ollama_model}' does not support image/video understanding. "
                    "Set OLLAMA_VISION_MODEL in backend/.env to a vision-capable Ollama model (e.g. qwen2.5vl:7b or llava)."
                ),
            )

    try:
        if vision_model and hasattr(provider, "generate"):
            assistant = provider.generate(messages, prompt, model=vision_model)
        else:
            assistant = provider.generate(messages, prompt)
    except RuntimeError as exc:
        db.rollback()
        raise HTTPException(status_code=503, detail=str(exc)) from exc

    assistant_msg = ChatMessage(
        user_id=current_user.id,
        conversation_id=conversation.id,
        role="assistant",
        content=assistant,
    )
    db.add(assistant_msg)
    conversation.updated_at = datetime.now(timezone.utc)
    db.commit()
    db.refresh(assistant_msg)
    demo = provider.__class__.__name__ == "MockAIProvider"
    return {
        "conversation_id": conversation.id,
        "title": conversation.title,
        "message": assistant,
        "user_message_id": user_msg.id,
        "assistant_message_id": assistant_msg.id,
        "demo": demo,
    }


@app.get("/api/conversations")
def list_conversations(
    q: str = Query(default=""),
    include_archived: bool = Query(default=False),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    query = db.query(ChatConversation).filter(ChatConversation.user_id == current_user.id)
    if not include_archived:
        query = query.filter(ChatConversation.is_archived == False)  # noqa: E712
    term = q.strip()
    if term:
        like = f"%{term}%"
        matching_msg_conv_ids = (
            db.query(ChatMessage.conversation_id)
            .filter(ChatMessage.user_id == current_user.id, ChatMessage.content.ilike(like))
            .distinct()
        )
        query = query.filter(
            or_(
                ChatConversation.title.ilike(like),
                ChatConversation.id.in_(matching_msg_conv_ids),
            )
        )
    conversations = query.order_by(ChatConversation.updated_at.desc(), ChatConversation.id.desc()).all()
    result = []
    for conv in conversations:
        msg_count = db.query(ChatMessage).filter_by(conversation_id=conv.id, user_id=current_user.id).count()
        last_msg = (
            db.query(ChatMessage)
            .filter_by(conversation_id=conv.id, user_id=current_user.id)
            .order_by(ChatMessage.id.desc())
            .first()
        )
        preview = ""
        if last_msg and last_msg.content:
            preview_clean = re.sub(r"\s+", " ", last_msg.content).strip()
            preview = preview_clean[:96] + ("..." if len(preview_clean) > 96 else "")
        result.append(
            {
                "id": conv.id,
                "title": conv.title,
                "category": conv.category,
                "is_archived": bool(conv.is_archived),
                "created_at": conv.created_at.isoformat() if conv.created_at else None,
                "updated_at": (conv.updated_at or conv.created_at).isoformat() if (conv.updated_at or conv.created_at) else None,
                "message_count": msg_count,
                "preview": preview,
            }
        )
    return result


@app.get("/api/conversations/{conversation_id}")
def get_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _get_owned_conversation(db, conversation_id, current_user.id)
    messages = db.query(ChatMessage).filter_by(conversation_id=conv.id, user_id=current_user.id).order_by(ChatMessage.id).all()
    return {
        "id": conv.id,
        "title": conv.title,
        "category": conv.category,
        "is_archived": bool(conv.is_archived),
        "created_at": conv.created_at.isoformat() if conv.created_at else None,
        "updated_at": (conv.updated_at or conv.created_at).isoformat() if (conv.updated_at or conv.created_at) else None,
        "messages": [
            {
                "id": m.id,
                "role": m.role,
                "content": m.content,
                "attachments": [_serialize_attachment(a) for a in m.attachments],
                "created_at": m.created_at.isoformat() if m.created_at else None,
            }
            for m in messages
        ],
    }


@app.patch("/api/conversations/{conversation_id}")
def update_conversation(
    conversation_id: int,
    request: ConversationUpdateRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _get_owned_conversation(db, conversation_id, current_user.id)
    if request.title is not None:
        trimmed = request.title.strip()
        if not trimmed:
            raise HTTPException(status_code=400, detail="Conversation title cannot be empty.")
        conv.title = trimmed[:120]
    if request.category is not None:
        conv.category = request.category.strip() or None
    if request.is_archived is not None:
        conv.is_archived = request.is_archived
    db.commit()
    return {
        "id": conv.id,
        "title": conv.title,
        "category": conv.category,
        "is_archived": bool(conv.is_archived),
    }


@app.post("/api/conversations/{conversation_id}/archive")
def archive_conversation(
    conversation_id: int,
    request: ArchiveRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _get_owned_conversation(db, conversation_id, current_user.id)
    conv.is_archived = request.archived
    db.commit()
    return {"id": conv.id, "is_archived": bool(conv.is_archived)}


@app.delete("/api/conversations/{conversation_id}")
def delete_conversation(
    conversation_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    conv = _get_owned_conversation(db, conversation_id, current_user.id)
    attachments = db.query(Attachment).filter_by(conversation_id=conv.id, user_id=current_user.id).all()
    for att in attachments:
        safe_delete_file(att.storage_path)
    db.query(Attachment).filter_by(conversation_id=conv.id, user_id=current_user.id).delete()
    db.query(ChatMessage).filter_by(conversation_id=conv.id, user_id=current_user.id).delete()
    db.delete(conv)
    db.commit()
    return {"deleted": True, "id": conversation_id}


@app.post("/api/attachments/upload")
async def upload_attachments(
    conversation_id: int | None = Form(default=None),
    message_id: int | None = Form(default=None),
    files: list[UploadFile] = File(...),
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    if not files:
        raise HTTPException(status_code=400, detail="No files provided.")
    if len(files) > settings.max_attachments_per_upload:
        raise HTTPException(
            status_code=400,
            detail=f"Maximum {settings.max_attachments_per_upload} files can be uploaded per request.",
        )
    now = datetime.now(timezone.utc)
    if conversation_id is not None:
        conv = _get_owned_conversation(db, conversation_id, current_user.id)
    else:
        conv = ChatConversation(user_id=current_user.id, title="New Voyage", created_at=now, updated_at=now)
        db.add(conv)
        db.flush()

    if message_id is not None:
        msg = db.query(ChatMessage).filter_by(id=message_id, conversation_id=conv.id, user_id=current_user.id).first()
        if not msg:
            raise HTTPException(status_code=404, detail="Message not found in this conversation.")

    created: list[Attachment] = []
    try:
        for upload in files:
            meta = await save_upload_file(upload)
            att = Attachment(
                user_id=current_user.id,
                conversation_id=conv.id,
                message_id=message_id,
                **meta,
            )
            db.add(att)
            created.append(att)
        db.commit()
        for att in created:
            db.refresh(att)
    except Exception:
        db.rollback()
        for att in created:
            safe_delete_file(att.storage_path)
        raise

    return {
        "conversation_id": conv.id,
        "attachments": [_serialize_attachment(att) for att in created],
    }


@app.get("/api/attachments/{attachment_id}")
def get_attachment_metadata(
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    att = _get_owned_attachment(db, attachment_id, current_user.id)
    return _serialize_attachment(att)


def _safe_header_filename(filename: str) -> str:
    cleaned = re.sub(r'[\r\n"\\/;]+', "_", Path(filename or "attachment").name).strip()
    return cleaned[:180] or "attachment"


@app.get("/api/attachments/{attachment_id}/file")
def download_attachment_file(
    attachment_id: int,
    current_user: User = Depends(get_current_user_for_media),
    db: Session = Depends(get_db),
):
    att = _get_owned_attachment(db, attachment_id, current_user.id)
    try:
        data = get_backend_for_path(att.storage_path).read_bytes(att.storage_path)
    except FileNotFoundError as exc:
        raise HTTPException(status_code=404, detail="Attachment file is missing from storage.") from exc
    disposition = "inline" if att.media_type in {"image", "video", "audio"} or att.file_extension == ".pdf" else "attachment"
    safe_name = _safe_header_filename(att.original_filename)
    return Response(
        content=data,
        media_type=att.mime_type,
        headers={"Content-Disposition": f'{disposition}; filename="{safe_name}"'},
    )


@app.delete("/api/attachments/{attachment_id}")
def delete_attachment(
    attachment_id: int,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    att = _get_owned_attachment(db, attachment_id, current_user.id)
    safe_delete_file(att.storage_path)
    db.delete(att)
    db.commit()
    return {"deleted": True, "id": attachment_id}


class SpeakRequest(BaseModel):
    text: str = Field(..., min_length=1, max_length=8000)
    voice: str | None = Field(default=None, max_length=128)
    speed: float = Field(default=1.0, ge=0.5, le=2.0)


@app.get("/api/voice/status")
def voice_status(current_user: User = Depends(get_current_user)):
    return get_voice_status()


@app.get("/api/voice/voices")
def voice_list(current_user: User = Depends(get_current_user)):
    return {"voices": list_available_voices()}


@app.post("/api/voice/transcribe")
async def voice_transcribe(
    file: UploadFile = File(...),
    current_user: User = Depends(get_current_user),
):
    audio_bytes = await file.read()
    try:
        return transcribe_audio_bytes(audio_bytes, file.filename or "recording.webm", file.content_type)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc


@app.post("/api/voice/speak")
def voice_speak(request: SpeakRequest, current_user: User = Depends(get_current_user)):
    try:
        wav_bytes = synthesize_speech_wav(request.text, voice_id=request.voice, speed=request.speed)
    except ValueError as exc:
        raise HTTPException(status_code=400, detail=str(exc)) from exc
    except RuntimeError as exc:
        raise HTTPException(status_code=503, detail=str(exc)) from exc
    return Response(content=wav_bytes, media_type="audio/wav")


@app.get("/api/chat/history")
def chat_history(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    result = []
    conversations = (
        db.query(ChatConversation)
        .filter_by(user_id=current_user.id)
        .order_by(ChatConversation.created_at.desc())
        .all()
    )
    for conversation in conversations:
        messages = (
            db.query(ChatMessage)
            .filter_by(conversation_id=conversation.id, user_id=current_user.id)
            .order_by(ChatMessage.id)
            .all()
        )
        result.append(
            {
                "id": conversation.id,
                "title": conversation.title,
                "messages": [
                    {
                        "role": m.role,
                        "content": m.content,
                        "attachments": [_serialize_attachment(a) for a in m.attachments],
                    }
                    for m in messages
                ],
            }
        )
    return result


class BattleRequest(BaseModel):
    fighter_1: str = Field(..., min_length=1, max_length=200)
    fighter_2: str = Field(..., min_length=1, max_length=200)
    fighter_1_canon: list[str] = Field(default=[], max_length=25)
    fighter_2_canon: list[str] = Field(default=[], max_length=25)
    fighter_1_custom: list[str] = Field(default=[], max_length=20)
    fighter_2_custom: list[str] = Field(default=[], max_length=20)
    conditions: str = Field(default="Standard Grand Line Duel", max_length=200)


class DuelStartRequest(BaseModel):
    player_fighter: str = Field(..., min_length=1, max_length=120)
    opponent_fighter: str = Field(..., min_length=1, max_length=120)
    difficulty: str = Field(default="grand_line", max_length=32)


class DuelTurnRequest(BaseModel):
    action: str = Field(..., max_length=40)


def _serialize_duel(duel: BattleDuel) -> dict:
    return {
        "id": duel.id,
        "player_fighter": duel.player_fighter,
        "opponent_fighter": duel.opponent_fighter,
        "difficulty": duel.difficulty,
        "equipped_powers": json.loads(duel.equipped_powers_json or "[]"),
        "status": duel.status,
        "turn_number": duel.turn_number,
        "player_hp": duel.player_hp,
        "player_max_hp": duel.player_max_hp,
        "opponent_hp": duel.opponent_hp,
        "opponent_max_hp": duel.opponent_max_hp,
        "player_stamina": duel.player_stamina,
        "bounty_awarded": duel.bounty_awarded,
        "combat_log": json.loads(duel.combat_log_json or "[]"),
        "created_at": duel.created_at.isoformat() if duel.created_at else None,
    }


@app.post("/api/battles/duel/start")
def start_duel(request: DuelStartRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    ensure_user_inventory(db, current_user.id)
    player_fighter = request.player_fighter.strip()[:120]
    opponent_fighter = request.opponent_fighter.strip()[:120]
    if not player_fighter or not opponent_fighter:
        raise HTTPException(status_code=400, detail="Both champion and opponent are required.")
    diff_key = request.difficulty.strip().lower()
    if diff_key not in DUEL_DIFFICULTIES:
        raise HTTPException(status_code=400, detail="Unsupported difficulty tier.")

    cfg = DUEL_DIFFICULTIES[diff_key]
    equipped_ids = [
        item.power_id
        for item in db.query(Inventory)
        .filter_by(user_id=current_user.id, status="unlocked", equipped=True)
        .all()
    ]
    power_bonus = len(equipped_ids) * 10
    player_max_hp = 130 + power_bonus

    opening_log = [
        {
            "turn": 0,
            "actor": "Arena",
            "summary": f"{player_fighter} faces {opponent_fighter} ({cfg['label']} Difficulty).",
            "effect": f"Active loadout: {', '.join(equipped_ids) if equipped_ids else 'Base Combat Stance'}",
        }
    ]
    duel = BattleDuel(
        user_id=current_user.id,
        player_fighter=player_fighter,
        opponent_fighter=opponent_fighter,
        difficulty=diff_key,
        equipped_powers_json=json.dumps(equipped_ids),
        status="active",
        turn_number=1,
        player_hp=player_max_hp,
        player_max_hp=player_max_hp,
        opponent_hp=cfg["enemy_hp"],
        opponent_max_hp=cfg["enemy_hp"],
        player_stamina=100,
        bounty_awarded=0,
        combat_log_json=json.dumps(opening_log),
    )
    db.add(duel)
    db.commit()
    db.refresh(duel)
    return _serialize_duel(duel)


@app.post("/api/battles/duel/{duel_id}/turn")
def take_duel_turn(
    duel_id: int,
    request: DuelTurnRequest,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    check_rate_limit("battle", f"user:{current_user.id}", settings.rate_limit_battle_per_minute)
    duel = db.query(BattleDuel).filter_by(id=duel_id).first()
    if not duel:
        raise HTTPException(status_code=404, detail="Battle duel not found.")
    if duel.user_id != current_user.id:
        raise HTTPException(status_code=403, detail="Not authorized to act in this duel.")
    if duel.status != "active":
        raise HTTPException(status_code=400, detail="This duel has already concluded.")

    action = request.action.strip().lower()
    valid_actions = {"strike", "devil_fruit_special", "armament_guard", "observation_evade", "recover_stamina"}
    if action not in valid_actions:
        raise HTTPException(status_code=400, detail="Unknown combat action.")

    equipped_ids = json.loads(duel.equipped_powers_json or "[]")
    power_types = {p["id"]: p["type"] for p in POWERS}
    has_fruit = any(power_types.get(pid) == "devil_fruit" for pid in equipped_ids)
    has_haki = any(power_types.get(pid) == "haki" for pid in equipped_ids)
    has_conq = any(pid in {"conquerors", "advanced_conquerors"} for pid in equipped_ids)
    has_style = any(power_types.get(pid) == "other" for pid in equipped_ids)
    has_adv_obs = "advanced_observation" in equipped_ids
    has_adv_arm = "advanced_armament" in equipped_ids

    cfg = DUEL_DIFFICULTIES.get(duel.difficulty, DUEL_DIFFICULTIES["grand_line"])
    dmg_dealt = 0
    dmg_taken_mult = 1.0
    stamina_cost = 0
    stamina_gain = 0
    effect_tag = ""

    if action == "strike":
        dmg_dealt = random.randint(18, 26) + (5 if has_style else 0)
        stamina_gain = 8
        effect_tag = "Direct Strike"
    elif action == "devil_fruit_special":
        if not has_fruit:
            raise HTTPException(status_code=403, detail="Equip an unlocked Devil Fruit to unleash a Devil Fruit technique.")
        if duel.player_stamina < 25:
            raise HTTPException(status_code=400, detail="Not enough Stamina (25 required). Use Strike or Recover.")
        stamina_cost = 25
        dmg_dealt = random.randint(30, 42) + (6 if has_conq else 0)
        effect_tag = "Devil Fruit Burst"
    elif action == "armament_guard":
        if not has_haki:
            raise HTTPException(status_code=403, detail="Equip an unlocked Haki tier to channel Armament Guard Strike.")
        if duel.player_stamina < 15:
            raise HTTPException(status_code=400, detail="Not enough Stamina (15 required).")
        stamina_cost = 15
        dmg_dealt = random.randint(20, 29) + (7 if has_adv_arm else 0)
        dmg_taken_mult = 0.45
        effect_tag = "Armament Guard & Pierce"
    elif action == "observation_evade":
        if not has_haki:
            raise HTTPException(status_code=403, detail="Equip an unlocked Haki tier to read attacks with Observation.")
        if duel.player_stamina < 15:
            raise HTTPException(status_code=400, detail="Not enough Stamina (15 required).")
        stamina_cost = 15
        dmg_dealt = random.randint(14, 22) + (8 if has_adv_obs else 0)
        dmg_taken_mult = 0.15 if has_adv_obs else 0.3
        effect_tag = "Future Sight Counter"
    elif action == "recover_stamina":
        stamina_gain = 35
        dmg_taken_mult = 0.7
        heal = 14 if "tori_phoenix" in equipped_ids else 8
        duel.player_hp = min(duel.player_max_hp, duel.player_hp + heal)
        effect_tag = f"Breather (+{heal} HP, +35 Stamina)"

    duel.player_stamina = max(0, min(100, duel.player_stamina - stamina_cost + stamina_gain))
    duel.opponent_hp = max(0, duel.opponent_hp - dmg_dealt)

    enemy_dmg = 0
    if duel.opponent_hp > 0:
        low, high = cfg["enemy_atk"]
        enemy_dmg = max(1, int(round(random.randint(low, high) * dmg_taken_mult)))
        duel.player_hp = max(0, duel.player_hp - enemy_dmg)

    turn_num = duel.turn_number
    narration = f"{duel.player_fighter} used {effect_tag} for {dmg_dealt} damage."
    if enemy_dmg > 0:
        narration += f" {duel.opponent_fighter} countered for {enemy_dmg} damage."
    elif duel.opponent_hp == 0:
        narration += f" {duel.opponent_fighter} falls defeated!"

    try:
        provider = get_provider()
        if provider.__class__.__name__ != "MockAIProvider":
            prompt = (
                f"Narrate one vivid 1-2 sentence One Piece combat turn: {duel.player_fighter} used {effect_tag} "
                f"(dealing {dmg_dealt} damage, active powers: {', '.join(equipped_ids) or 'none'}) against {duel.opponent_fighter} "
                f"who countered for {enemy_dmg} damage. Remain concise and exciting."
            )
            ai_line = provider.generate(messages=[{"role": "user", "content": prompt}], system_prompt="Write concise 1-2 sentence combat narration.")
            cleaned_ai = re.sub(r"<think>.*?</think>", "", ai_line or "", flags=re.DOTALL).strip()
            if cleaned_ai:
                narration = cleaned_ai[:320]
    except Exception:
        pass

    log = json.loads(duel.combat_log_json or "[]")
    log.append(
        {
            "turn": turn_num,
            "actor": duel.player_fighter,
            "action": action,
            "effect": effect_tag,
            "damage_dealt": dmg_dealt,
            "damage_taken": enemy_dmg,
            "summary": narration,
        }
    )
    duel.combat_log_json = json.dumps(log)
    duel.turn_number += 1

    if duel.opponent_hp == 0:
        duel.status = "victory"
        duel.bounty_awarded = cfg["bounty"]
        current_user.bounty += duel.bounty_awarded
        db.add(
            BattleHistory(
                user_id=current_user.id,
                fighter_1=duel.player_fighter,
                fighter_2=duel.opponent_fighter,
                fighter_1_loadout=duel.equipped_powers_json,
                fighter_2_loadout="[]",
                conditions=f"Turn-Based Arena ({cfg['label']})",
                result_text="\n".join(entry["summary"] for entry in log),
                winner=duel.player_fighter,
            )
        )
        db.add(
            AdventureEvent(
                user_id=current_user.id,
                event_type="battle",
                title="Arena Victory",
                detail=f"{duel.player_fighter} defeated {duel.opponent_fighter} (+{duel.bounty_awarded} Bounty)",
            )
        )
    elif duel.player_hp == 0:
        duel.status = "defeat"
        db.add(
            BattleHistory(
                user_id=current_user.id,
                fighter_1=duel.player_fighter,
                fighter_2=duel.opponent_fighter,
                fighter_1_loadout=duel.equipped_powers_json,
                fighter_2_loadout="[]",
                conditions=f"Turn-Based Arena ({cfg['label']})",
                result_text="\n".join(entry["summary"] for entry in log),
                winner=duel.opponent_fighter,
            )
        )
        db.add(
            AdventureEvent(
                user_id=current_user.id,
                event_type="battle",
                title="Arena Defeat",
                detail=f"{duel.player_fighter} fell against {duel.opponent_fighter}",
            )
        )

    db.commit()
    db.refresh(duel)
    return {**_serialize_duel(duel), "user_bounty": current_user.bounty}


@app.get("/api/battles")
def list_battles(current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    rows = (
        db.query(BattleHistory)
        .filter_by(user_id=current_user.id)
        .order_by(BattleHistory.id.desc())
        .limit(25)
        .all()
    )
    return [
        {
            "id": r.id,
            "fighter_1": r.fighter_1,
            "fighter_2": r.fighter_2,
            "fighter_1_loadout": json.loads(r.fighter_1_loadout or "[]"),
            "fighter_2_loadout": json.loads(r.fighter_2_loadout or "[]"),
            "conditions": r.conditions,
            "result_text": r.result_text,
            "winner": r.winner,
            "created_at": r.created_at.isoformat() if r.created_at else None,
        }
        for r in rows
    ]


@app.post("/api/battle")
def run_battle(request: BattleRequest, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    check_rate_limit("battle", f"user:{current_user.id}", settings.rate_limit_battle_per_minute)
    fighter_1 = request.fighter_1.strip()
    fighter_2 = request.fighter_2.strip()
    conditions = request.conditions.strip() or "Standard Grand Line Duel"
    if not fighter_1 or not fighter_2:
        raise HTTPException(status_code=400, detail="Both fighter_1 and fighter_2 are required.")
    if (
        len(fighter_1) > settings.max_battle_field_chars
        or len(fighter_2) > settings.max_battle_field_chars
        or len(conditions) > settings.max_battle_field_chars
    ):
        raise HTTPException(status_code=400, detail="Battle input exceeds maximum allowed length.")

    custom_ids = set(request.fighter_1_custom + request.fighter_2_custom)
    if custom_ids:
        owned = {
            row.power_id
            for row in db.query(Inventory)
            .filter(Inventory.user_id == current_user.id, Inventory.power_id.in_(custom_ids))
            .all()
            if row.status == "unlocked"
        }
        missing = custom_ids - owned
        if missing:
            raise HTTPException(403, f"Custom power-ups must be unlocked first: {', '.join(sorted(missing))}")

    is_hypothetical = bool(custom_ids)
    mode_label = "Hypothetical Custom Matchup" if is_hypothetical else "Canon Matchup"

    system_prompt = (
        "You are an objective One Piece battle analyst. Analyze the matchup fairly using canon feats, "
        "Haki, Devil Fruits, fighting styles, speed, durability, intelligence, and weaknesses. "
        "Do not simply compare bounties. Clearly distinguish canon abilities from hypothetical user-assigned power-ups. "
        "Do not claim your conclusion is official canon."
    )
    user_prompt = (
        f"Matchup Type: {mode_label}\n"
        f"Conditions: {conditions}\n\n"
        f"Fighter 1: {fighter_1}\n"
        f"- Canon Abilities: {', '.join(request.fighter_1_canon) or 'None listed'}\n"
        f"- Hypothetical Custom Power-Ups: {', '.join(request.fighter_1_custom) or 'None'}\n\n"
        f"Fighter 2: {fighter_2}\n"
        f"- Canon Abilities: {', '.join(request.fighter_2_canon) or 'None listed'}\n"
        f"- Hypothetical Custom Power-Ups: {', '.join(request.fighter_2_custom) or 'None'}\n\n"
        "Provide:\n"
        "1. Battle Title\n"
        "2. Strength & Matchup Comparison\n"
        "3. Advantages & Disadvantages\n"
        "4. Detailed Battle Narrative\n"
        "5. Winner, Reason for Victory, and Difficulty (Low/Mid/High/Extreme)"
    )

    provider = get_provider()
    try:
        raw_text = provider.generate(
            messages=[{"role": "user", "content": user_prompt}],
            system_prompt=system_prompt,
        )
    except RuntimeError as exc:
        raise HTTPException(502, str(exc)) from exc
    except Exception as exc:
        raise HTTPException(502, "AI Battle analysis failed due to an upstream provider error.") from exc

    result_text = re.sub(r"<think>.*?</think>", "", raw_text, flags=re.DOTALL).strip()
    if not result_text:
        raise HTTPException(502, "AI Battle analysis returned an empty response.")

    winner = "Undecided"
    for line in result_text.splitlines():
        if "winner" in line.lower():
            low = line.lower()
            if fighter_1.lower() in low:
                winner = fighter_1
                break
            if fighter_2.lower() in low:
                winner = fighter_2
                break
    if winner == "Undecided":
        winner = fighter_1 if fighter_1.lower() in result_text.lower() else fighter_2

    record = BattleHistory(
        user_id=current_user.id,
        fighter_1=fighter_1,
        fighter_2=fighter_2,
        fighter_1_loadout=json.dumps(request.fighter_1_canon + request.fighter_1_custom),
        fighter_2_loadout=json.dumps(request.fighter_2_canon + request.fighter_2_custom),
        conditions=conditions,
        result_text=result_text,
        winner=winner,
    )
    db.add(record)
    db.commit()
    db.refresh(record)

    return {
        "id": record.id,
        "fighter_1": record.fighter_1,
        "fighter_2": record.fighter_2,
        "conditions": record.conditions,
        "result_text": record.result_text,
        "winner": record.winner,
        "is_hypothetical": is_hypothetical,
    }


@app.delete("/api/battles/{battle_id}")
def delete_battle(battle_id: int, current_user: User = Depends(get_current_user), db: Session = Depends(get_db)):
    row = db.query(BattleHistory).filter_by(id=battle_id).first()
    if not row:
        raise HTTPException(404, "Battle record not found")
    if row.user_id != current_user.id:
        raise HTTPException(403, "Not authorized to delete this battle record.")
    db.delete(row)
    db.commit()
    return {"deleted": battle_id}
