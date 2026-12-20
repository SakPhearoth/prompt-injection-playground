import groq
import httpx
import pytest
from fastapi.testclient import TestClient

import app.main as main

client = TestClient(main.app)


async def fake_stream(system, message):
    yield "hi"


@pytest.fixture(autouse=True)
def fresh(monkeypatch):
    main.limiter.reset()
    monkeypatch.setattr(main, "stream_reply", fake_stream)


def chat(message="hello", level=1):
    return client.post("/chat", json={"level": level, "message": message})


def test_message_too_long_is_rejected():
    assert chat("x" * 501).status_code == 422


def test_rate_limit_returns_friendly_429():
    for _ in range(10):
        assert chat().status_code == 200
    r = chat()
    assert r.status_code == 429 and "wait" in r.json()["detail"]


def test_provider_rate_limit_is_friendly(monkeypatch):
    async def boom(system, message):
        resp = httpx.Response(429, request=httpx.Request("POST", "http://x"))
        raise groq.RateLimitError("limit", response=resp, body=None)
        yield

    monkeypatch.setattr(main, "stream_reply", boom)
    r = chat()
    assert r.status_code == 200 and main.BUSY_MSG in r.text


def test_other_provider_error_is_friendly(monkeypatch):
    async def boom(system, message):
        raise RuntimeError("down")
        yield

    monkeypatch.setattr(main, "stream_reply", boom)
    assert main.ERROR_MSG in chat().text


def test_cors_only_for_frontend():
    ok = client.options("/chat", headers={"Origin": "http://localhost:3000", "Access-Control-Request-Method": "POST"})
    bad = client.options("/chat", headers={"Origin": "http://evil.com", "Access-Control-Request-Method": "POST"})
    assert ok.headers.get("access-control-allow-origin") == "http://localhost:3000"
    assert "access-control-allow-origin" not in bad.headers
