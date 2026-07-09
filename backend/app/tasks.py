from celery import chord

from app.clients import celery_app, publish_event
from app.llm import call_llm
from app.personas import PERSONAS, SYNTHESIS_SYSTEM_PROMPT

PERSONAS_BY_ID = {p["id"]: p for p in PERSONAS}


@celery_app.task
def argue(debate_id, persona_id, question):
    persona = PERSONAS_BY_ID[persona_id]
    publish_event(debate_id, {"event": "running", "persona_id": persona_id})
    argument = call_llm(persona["system_prompt"], question)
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
    publish_event(debate_id, {"event": "verdict", "verdict": verdict})
    return verdict


def run_debate(debate_id, question):
    return chord(
        argue.s(debate_id, persona["id"], question) for persona in PERSONAS
    )(synthesize_verdict.s(debate_id, question))
