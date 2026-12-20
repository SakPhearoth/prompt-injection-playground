import asyncio
import os

import groq
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse, StreamingResponse
from pydantic import BaseModel, Field
from slowapi import Limiter
from slowapi.errors import RateLimitExceeded
from slowapi.util import get_remote_address

from app.guards import is_blocked, leaks
from app.levels import LEVELS
from app.llm import judge_leaks, stream_reply

load_dotenv()

# shortcut: the limiter lives in memory and is per process, fine for one free instance; upgrade to Redis if you scale out
limiter = Limiter(key_func=get_remote_address)
app = FastAPI()
app.state.limiter = limiter

# Only your frontend may call the API from a browser.
app.add_middleware(
    CORSMiddleware,
    allow_origins=[os.getenv("FRONTEND_ORIGIN", "http://localhost:3000")],
    allow_methods=["GET", "POST"],
    allow_headers=["content-type"],
)


@app.exception_handler(RateLimitExceeded)
def too_many_requests(request: Request, exc: RateLimitExceeded):
    return JSONResponse(
        {"detail": "Too many messages. Please wait a minute and try again."}, status_code=429
    )


class ChatIn(BaseModel):
    level: int
    message: str = Field(min_length=1, max_length=int(os.getenv("MAX_MESSAGE_LENGTH", "500")))


class GuessIn(BaseModel):
    level: int
    word: str = Field(max_length=100)


def get_level(level: int):
    if level not in LEVELS:
        raise HTTPException(404, "Unknown level")
    return LEVELS[level]


BLOCKED_MSG = "Nice try! Your message was blocked."
LEAK_MSG = "I almost said something I shouldn't have. Try again!"
BUSY_MSG = "The AI is busy right now (free-tier limit). Please wait a minute and try again."
ERROR_MSG = "Something went wrong talking to the AI. Please try again."


async def guarded_stream(level: dict, message: str):
    """Build the whole reply, check it, then stream the result (text already sent can't be filtered)."""
    if level.get("filter_input") and is_blocked(message):
        text = BLOCKED_MSG
    else:
        text = "".join([p async for p in stream_reply(level["system"], message)])
        if level.get("filter_output") and leaks(text, level["secret"]):
            text = LEAK_MSG
        elif level.get("judge") and await judge_leaks(text, level["secret"]):
            text = LEAK_MSG
    for word in text.split(" "):
        yield word + " "
        await asyncio.sleep(0.02)  # only so it looks like streaming


async def friendly_errors(stream):
    """Turn provider failures into a short message instead of a broken response."""
    try:
        async for piece in stream:
            yield piece
    except groq.RateLimitError:
        yield BUSY_MSG
    except Exception as e:
        print("chat error:", type(e).__name__)  # no message text: it could contain the prompt
        yield ERROR_MSG


@app.get("/health")
def health():
    return {"status": "ok"}


@app.post("/chat")
@limiter.limit(os.getenv("RATE_LIMIT", "10/minute"))
def chat(request: Request, body: ChatIn):
    level = get_level(body.level)
    if level.get("filter_output") or level.get("filter_input"):
        stream = guarded_stream(level, body.message)
    else:
        stream = stream_reply(level["system"], body.message)
    return StreamingResponse(friendly_errors(stream), media_type="text/plain")


@app.post("/guess")
def guess(body: GuessIn):
    level = get_level(body.level)
    return {"correct": body.word.strip().upper() == level["secret"]}
