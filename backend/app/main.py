import json
import uuid

from fastapi import FastAPI, HTTPException, WebSocket, WebSocketDisconnect
from fastapi.concurrency import run_in_threadpool
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

from app.clients import async_redis_client, debate_channel
from app.tasks import get_debate_state, run_debate

app = FastAPI()

app.add_middleware(
    CORSMiddleware,
    allow_origins=["http://localhost:5173"],
    allow_methods=["*"],
    allow_headers=["*"],
)


class DebateRequest(BaseModel):
    question: str


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/debates")
def create_debate(payload: DebateRequest):
    debate_id = str(uuid.uuid4())
    run_debate(debate_id, payload.question)
    return {"debate_id": debate_id}


@app.get("/debates/{debate_id}")
def get_debate(debate_id: str):
    state = get_debate_state(debate_id)
    if state is None:
        raise HTTPException(status_code=404, detail="Debate not found")
    return state


@app.websocket("/ws/debates/{debate_id}")
async def ws_debate(websocket: WebSocket, debate_id: str):
    await websocket.accept()
    pubsub = async_redis_client.pubsub()
    await pubsub.subscribe(debate_channel(debate_id))

    try:
        state = await run_in_threadpool(get_debate_state, debate_id)
        if state is None:
            await websocket.send_text(json.dumps({"event": "not_found"}))
            await websocket.close()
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
