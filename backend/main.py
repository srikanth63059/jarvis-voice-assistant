import os
from typing import List, Literal

import httpx
from dotenv import load_dotenv
from fastapi import FastAPI, HTTPException
from fastapi.middleware.cors import CORSMiddleware
from pydantic import BaseModel

load_dotenv()

OLLAMA_URL = os.getenv(
    "OLLAMA_URL",
    "http://localhost:11434/api/chat"
)

OLLAMA_MODEL = os.getenv(
    "OLLAMA_MODEL",
    "llama3.2:3b"
)

app = FastAPI(
    title="JARVIS Local AI API",
    version="2.0.0"
)

app.add_middleware(
    CORSMiddleware,
    allow_origins=[
        "http://localhost:5173",
        "http://127.0.0.1:5173",
    ],
    allow_credentials=True,
    allow_methods=["*"],
    allow_headers=["*"],
)

SYSTEM_PROMPT = """
You are JARVIS, a helpful personal AI voice assistant.

Speak naturally and conversationally.

Keep responses reasonably short because your responses
will be converted into speech.

Do not use complicated markdown unless the user asks.

Be helpful, calm, intelligent and concise.

You may occasionally call the user sir, but don't overuse it.
"""


class Message(BaseModel):
    role: Literal["user", "assistant"]
    content: str


class ChatRequest(BaseModel):
    message: str
    history: List[Message] = []


class ChatResponse(BaseModel):
    reply: str


@app.get("/")
def root():
    return {
        "message": "JARVIS Local AI API is running"
    }


@app.get("/api/health")
async def health():

    try:
        async with httpx.AsyncClient(timeout=5) as client:

            response = await client.get(
                "http://localhost:11434/api/tags"
            )

            response.raise_for_status()

        models = response.json().get("models", [])

        model_names = [
            model.get("name")
            for model in models
        ]

        configured = OLLAMA_MODEL in model_names

        return {
            "status": "ok",
            "ai": "ollama",
            "model": OLLAMA_MODEL,
            "ollama_running": True,
            "model_available": configured
        }

    except Exception:
        return {
            "status": "ok",
            "ai": "ollama",
            "model": OLLAMA_MODEL,
            "ollama_running": False,
            "model_available": False
        }


@app.post("/api/chat", response_model=ChatResponse)
async def chat(request: ChatRequest):

    messages = [
        {
            "role": "system",
            "content": SYSTEM_PROMPT
        }
    ]

    for item in request.history[-12:]:

        messages.append({
            "role": item.role,
            "content": item.content
        })

    messages.append({
        "role": "user",
        "content": request.message
    })

    payload = {
        "model": OLLAMA_MODEL,
        "messages": messages,
        "stream": False
    }

    try:

        async with httpx.AsyncClient(timeout=120) as client:

            response = await client.post(
                OLLAMA_URL,
                json=payload
            )

            response.raise_for_status()

            data = response.json()

        reply = (
            data
            .get("message", {})
            .get("content", "")
            .strip()
        )

        if not reply:

            reply = (
                "I am sorry, sir. "
                "I could not generate a response."
            )

        return ChatResponse(reply=reply)

    except httpx.ConnectError:

        raise HTTPException(
            status_code=503,
            detail=(
                "Ollama is not running. "
                "Please start Ollama and try again."
            )
        )

    except httpx.HTTPStatusError as exc:

        raise HTTPException(
            status_code=500,
            detail=f"Ollama error: {exc.response.text}"
        )

    except Exception as exc:

        raise HTTPException(
            status_code=500,
            detail=str(exc)
        )