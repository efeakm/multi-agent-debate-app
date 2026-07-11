import json

from celery import chord

from app.clients import celery_app, debate_state_key, publish_event, redis_client
from app.llm import call_llm
from app.personas import PERSONAS, SYNTHESIS_SYSTEM_PROMPT

PERSONAS_BY_ID = {p["id"]: p for p in PERSONAS}


def _set_persona_state(debate_id, persona_id, status, argument=None):
    redis_client.hset(
        debate_state_key(debate_id),
        f"persona:{persona_id}",
        json.dumps({"status": status, "argument": argument}),
    )


def init_debate_state(debate_id, question, user_id):
    key = debate_state_key(debate_id)
    redis_client.hset(
        key,
        mapping={
            "question": question,
            "user_id": user_id,
            **{
                f"persona:{p['id']}": json.dumps({"status": "queued", "argument": None})
                for p in PERSONAS
            },
        },
    )
    redis_client.expire(key, 3600)


def get_debate_state(debate_id):
    raw = redis_client.hgetall(debate_state_key(debate_id))
    if not raw:
        return None
    personas = []
    for persona in PERSONAS:
        field = raw.get(f"persona:{persona['id']}")
        data = json.loads(field) if field else {"status": "queued", "argument": None}
        personas.append({"id": persona["id"], "label": persona["label"], **data})
    return {
        "debate_id": debate_id,
        "question": raw.get("question"),
        "user_id": raw.get("user_id"),
        "personas": personas,
        "verdict": raw.get("verdict"),
    }


@celery_app.task
def argue(debate_id, persona_id, question):
    persona = PERSONAS_BY_ID[persona_id]
    _set_persona_state(debate_id, persona_id, "running")
    publish_event(debate_id, {"event": "running", "persona_id": persona_id})
    argument = call_llm(persona["system_prompt"], question)
    _set_persona_state(debate_id, persona_id, "done", argument)
    publish_event(
        debate_id,
        {"event": "done", "persona_id": persona_id, "argument": argument},
    )
    return {"persona_id": persona_id, "argument": argument}


@celery_app.task
def synthesize_verdict(argument_results, debate_id, question):
    transcript = "\n\n".join(
        f"{PERSONAS_BY_ID[result['persona_id']]['label']}: {result['argument']}"
        for result in argument_results
    )
    user_prompt = (
        f"Question: {question}\n\n"
        f"Arguments:\n{transcript}\n\n"
        "Synthesize a balanced verdict on this question."
    )
    verdict = call_llm(SYNTHESIS_SYSTEM_PROMPT, user_prompt)
    redis_client.hset(debate_state_key(debate_id), "verdict", verdict)
    publish_event(debate_id, {"event": "verdict", "verdict": verdict})
    return verdict


def run_debate(debate_id, question, user_id):
    init_debate_state(debate_id, question, user_id)
    return chord(
        argue.s(debate_id, persona["id"], question) for persona in PERSONAS
    )(synthesize_verdict.s(debate_id, question))
