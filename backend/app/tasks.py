import json

from celery import chord
from sqlalchemy import text

from app.clients import celery_app, publish_event
from app.db import SessionLocal
from app.llm import call_llm, stream_llm
from app.models import Debate
from app.personas import PERSONAS, SYNTHESIS_SYSTEM_PROMPT

PERSONAS_BY_ID = {p["id"]: p for p in PERSONAS}


def _update_persona_state(debate_id, persona_id, status, argument=None):
    db = SessionLocal()
    try:
        db.execute(
            text(
                "UPDATE debates SET personas_state = jsonb_set(personas_state, :path, CAST(:value AS jsonb)) "
                "WHERE id = :debate_id"
            ),
            {
                "path": [persona_id],
                "value": json.dumps({"status": status, "argument": argument}),
                "debate_id": debate_id,
            },
        )
        db.commit()
    finally:
        db.close()


def _set_verdict(debate_id, verdict):
    db = SessionLocal()
    try:
        db.query(Debate).filter(Debate.id == debate_id).update(
            {"verdict": verdict, "status": "done"}
        )
        db.commit()
    finally:
        db.close()


def get_debate(db, debate_id):
    return db.get(Debate, debate_id)


def serialize_debate(debate):
    personas = []
    for persona in PERSONAS:
        data = debate.personas_state.get(
            persona["id"], {"status": "queued", "argument": None}
        )
        personas.append({"id": persona["id"], "label": persona["label"], **data})
    return {
        "debate_id": debate.id,
        "question": debate.question,
        "personas": personas,
        "verdict": debate.verdict,
    }


def serialize_debate_summary(debate):
    return {
        "debate_id": debate.id,
        "question": debate.question,
        "status": debate.status,
        "verdict": debate.verdict,
        "created_at": debate.created_at,
    }


@celery_app.task
def argue(debate_id, persona_id, question):
    persona = PERSONAS_BY_ID[persona_id]
    _update_persona_state(debate_id, persona_id, "running")
    publish_event(debate_id, {"event": "running", "persona_id": persona_id})

    argument = ""
    for delta in stream_llm(persona["system_prompt"], question):
        argument += delta
        publish_event(debate_id, {"event": "token", "persona_id": persona_id, "delta": delta})

    _update_persona_state(debate_id, persona_id, "done", argument)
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
    _set_verdict(debate_id, verdict)
    publish_event(debate_id, {"event": "verdict", "verdict": verdict})
    return verdict


def run_debate(debate_id, question, user_id):
    db = SessionLocal()
    try:
        debate = Debate(
            id=debate_id,
            user_id=user_id,
            question=question,
            personas_state={
                p["id"]: {"status": "queued", "argument": None} for p in PERSONAS
            },
            status="running",
        )
        db.add(debate)
        db.commit()
    finally:
        db.close()

    return chord(
        argue.s(debate_id, persona["id"], question) for persona in PERSONAS
    )(synthesize_verdict.s(debate_id, question))
