import os
from typing import Iterator

from dotenv import load_dotenv
from google import genai
from google.genai import types

load_dotenv()

MODEL = os.environ.get("GEMINI_MODEL", "gemini-2.5-flash")

_client = genai.Client(api_key=os.environ["GEMINI_API_KEY"])


def call_llm(system_prompt: str, user_prompt: str) -> str:
    response = _client.models.generate_content(
        model=MODEL,
        contents=user_prompt,
        config=types.GenerateContentConfig(system_instruction=system_prompt),
    )
    if not response.text:
        finish_reason = response.candidates[0].finish_reason if response.candidates else "no candidates"
        raise RuntimeError(f"Empty response from Gemini (finish_reason={finish_reason})")
    return response.text


def stream_llm(system_prompt: str, user_prompt: str) -> Iterator[str]:
    stream = _client.models.generate_content_stream(
        model=MODEL,
        contents=user_prompt,
        config=types.GenerateContentConfig(system_instruction=system_prompt),
    )
    got_text = False
    for chunk in stream:
        if chunk.text:
            got_text = True
            yield chunk.text
    if not got_text:
        raise RuntimeError("Empty response from Gemini (streaming)")
