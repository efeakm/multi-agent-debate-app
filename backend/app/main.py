import json
import os
import uuid
from contextlib import asynccontextmanager

from fastapi import Depends, FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from jose import JWTError
from pydantic import BaseModel, EmailStr
from sqlalchemy.orm import Session

from app.auth import (
    create_access_token,
    decode_access_token,
    get_current_user,
    hash_password,
    verify_password,
)
from app.clients import async_redis_client, debate_channel
from app.db import Base, SessionLocal, engine, get_db
from app.models import Debate, User
from app.tasks import get_debate, run_debate, serialize_debate, serialize_debate_summary


@asynccontextmanager
async def lifespan(app: FastAPI):
    Base.metadata.create_all(bind=engine)
    yield


app = FastAPI(lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=os.environ.get("CORS_ORIGINS", "http://localhost:5173").split(","),
    allow_methods=["*"],
    allow_headers=["*"],
)


class DebateRequest(BaseModel):
    question: str


class SignupRequest(BaseModel):
    email: EmailStr
    password: str


class LoginRequest(BaseModel):
    email: EmailStr
    password: str


class TokenResponse(BaseModel):
    access_token: str
    token_type: str = "bearer"


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/auth/signup", response_model=TokenResponse)
def signup(payload: SignupRequest, db: Session = Depends(get_db)):
    existing = db.query(User).filter(User.email == payload.email).first()
    if existing is not None:
        raise HTTPException(status_code=400, detail="Email already registered")
    user = User(email=payload.email, hashed_password=hash_password(payload.password))
    db.add(user)
    db.commit()
    db.refresh(user)
    return TokenResponse(access_token=create_access_token(user.id))


@app.post("/auth/login", response_model=TokenResponse)
def login(payload: LoginRequest, db: Session = Depends(get_db)):
    user = db.query(User).filter(User.email == payload.email).first()
    if user is None or not verify_password(payload.password, user.hashed_password):
        raise HTTPException(status_code=401, detail="Invalid email or password")
    return TokenResponse(access_token=create_access_token(user.id))


@app.post("/debates")
def create_debate(payload: DebateRequest, current_user: User = Depends(get_current_user)):
    debate_id = str(uuid.uuid4())
    run_debate(debate_id, payload.question, current_user.id)
    return {"debate_id": debate_id}


@app.get("/debates")
def list_debates(
    current_user: User = Depends(get_current_user), db: Session = Depends(get_db)
):
    debates = (
        db.query(Debate)
        .filter(Debate.user_id == current_user.id)
        .order_by(Debate.created_at.desc())
        .all()
    )
    return [serialize_debate_summary(debate) for debate in debates]


@app.get("/debates/{debate_id}")
def get_debate_route(
    debate_id: str,
    current_user: User = Depends(get_current_user),
    db: Session = Depends(get_db),
):
    debate = get_debate(db, debate_id)
    if debate is None or debate.user_id != current_user.id:
        raise HTTPException(status_code=404, detail="Debate not found")
    return serialize_debate(debate)


def _load_snapshot(token: str, debate_id: str) -> tuple[User | None, dict | None]:
    try:
        user_id = decode_access_token(token)
    except JWTError:
        return None, None
    db = SessionLocal()
    try:
        user = db.get(User, user_id)
        if user is None:
            return None, None
        debate = get_debate(db, debate_id)
        if debate is None or debate.user_id != user.id:
            return user, None
        return user, serialize_debate(debate)
    finally:
        db.close()


@app.websocket("/ws/debates/{debate_id}")
async def ws_debate(websocket: WebSocket, debate_id: str):
    await websocket.accept()

    token = websocket.query_params.get("token")
    user, state = (
        await run_in_threadpool(_load_snapshot, token, debate_id)
        if token
        else (None, None)
    )
    if user is None:
        await websocket.close(code=4401, reason="unauthorized")
        return

    pubsub = async_redis_client.pubsub()
    await pubsub.subscribe(debate_channel(debate_id))

    try:
        if state is None:
            await websocket.send_text(json.dumps({"event": "not_found"}))
            await websocket.close(code=1000)
            return

        await websocket.send_text(json.dumps({"event": "snapshot", **state}))

        async for message in pubsub.listen():
            if message["type"] == "message":
                await websocket.send_text(message["data"])
    except WebSocketDisconnect:
        pass
    finally:
        await pubsub.unsubscribe(debate_channel(debate_id))
        await pubsub.close()
