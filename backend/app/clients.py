import json
import os

import redis
from celery import Celery

REDIS_URL = os.environ.get("REDIS_URL", "redis://localhost:6379/0")

celery_app = Celery(
    "debate_app",
    broker=REDIS_URL,
    backend=REDIS_URL,
    include=["app.tasks"],
)

redis_client = redis.Redis.from_url(REDIS_URL, decode_responses=True)


def debate_channel(debate_id: str) -> str:
    return f"debate:{debate_id}"


def publish_event(debate_id: str, event: dict) -> None:
    redis_client.publish(debate_channel(debate_id), json.dumps(event))
