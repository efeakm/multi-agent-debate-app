import json
import os

import redis
import redis.asyncio as redis_asyncio
from celery import Celery

REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "debate_app",
    broker=REDIS_URL,
    backend=REDIS_URL,
    include=["app.tasks"],
)

# Sync client: used by Celery tasks (sync workers) and sync FastAPI routes.
redis_client = redis.Redis.from_url(REDIS_URL, decode_responses=True)

# Async client: used by the WebSocket endpoint so pub/sub listening doesn't block FastAPI's event loop.
async_redis_client = redis_asyncio.Redis.from_url(REDIS_URL, decode_responses=True)


def debate_channel(debate_id: str) -> str:
    return f"debate:{debate_id}"


def debate_state_key(debate_id: str) -> str:
    return f"debate:{debate_id}:state"


def publish_event(debate_id: str, event: dict) -> None:
    redis_client.publish(debate_channel(debate_id), json.dumps(event))
