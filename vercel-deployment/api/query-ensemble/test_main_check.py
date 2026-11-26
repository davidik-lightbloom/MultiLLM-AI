"""HTTP-level tests for POST /api/check: auth, request wiring, and error mapping.
The engine itself is covered in test_check_engine.py."""

import os
import sys
from pathlib import Path

os.environ.setdefault("INTERNAL_API_SECRET", "test-secret")

_VENDORED_DIR = str(Path(__file__).resolve().parent)
_SHARED_MODULE_NAMES = ("main", "local_models", "ai_client", "token_optimizer", "prompt_router")
_saved_modules = {name: sys.modules.pop(name) for name in _SHARED_MODULE_NAMES if name in sys.modules}
if _VENDORED_DIR in sys.path:
    sys.path.remove(_VENDORED_DIR)
sys.path.insert(0, _VENDORED_DIR)

try:
    import main
finally:
    for _name in _SHARED_MODULE_NAMES:
        sys.modules.pop(_name, None)
    sys.modules.update(_saved_modules)

import pytest
from fastapi.testclient import TestClient

AUTH = {"x-internal-secret": os.environ["INTERNAL_API_SECRET"]}


class P:
    name = "Fake"
    model = "fake"

    def size(self):
        return 1


@pytest.fixture
def client(monkeypatch):
    monkeypatch.setattr(main, "_resolve_request_providers", lambda request: [P()])
    return TestClient(main.app)


def test_check_requires_the_internal_secret(client):
    assert client.post("/api/check", json={"draft": "x"}).status_code in (401, 403)


def test_check_passes_the_request_to_the_engine_and_adds_ids(client, monkeypatch):
    seen = {}

    def fake_run_check(draft, sources, providers, verifiers, redaction, redact):
        seen.update(draft=draft, sources=sources, verifiers=verifiers, redaction=redaction, n=len(providers))
        return {"claims": [], "confidence": None}

    monkeypatch.setattr(main, "run_check", fake_run_check)
    resp = client.post(
        "/api/check",
        json={"draft": "Some draft.", "sources": [{"label": "A", "text": "src"}], "verifiers": 3},
        headers=AUTH,
    )
    body = resp.json()
    assert resp.status_code == 200
    assert seen == {"draft": "Some draft.", "sources": [{"label": "A", "text": "src"}], "verifiers": 3, "redaction": True, "n": 1}
    assert body["request_id"] and body["latency_ms"] >= 0


def test_check_resolves_providers_with_the_callers_key_policy(monkeypatch):
    captured = {}

    def fake_resolve(request):
        captured.update(key_policy=request.key_policy, keys=request.provider_keys, only=request.providers_only)
        return [P()]

    monkeypatch.setattr(main, "_resolve_request_providers", fake_resolve)
    monkeypatch.setattr(main, "run_check", lambda *a, **k: {"claims": []})
    TestClient(main.app).post(
        "/api/check",
        json={"draft": "d", "key_policy": "byok_only", "provider_keys": {"groq": ["k"]}, "providers_only": ["groq"]},
        headers=AUTH,
    )
    assert captured == {"key_policy": "byok_only", "keys": {"groq": ["k"]}, "only": ["groq"]}


def test_check_maps_engine_errors_to_http_statuses(client, monkeypatch):
    import check_engine as ce

    def raising(exc):
        def _run(*a, **k):
            raise exc

        return _run

    monkeypatch.setattr(main, "run_check", raising(ce.CheckInputError("Paste a draft to check.")))
    bad = client.post("/api/check", json={"draft": ""}, headers=AUTH)
    assert (bad.status_code, bad.json()["detail"]) == (400, "Paste a draft to check.")

    monkeypatch.setattr(main, "run_check", raising(ce.CheckUnavailableError("None answered.")))
    assert client.post("/api/check", json={"draft": "d"}, headers=AUTH).status_code == 503

    monkeypatch.setattr(main, "run_check", raising(RuntimeError("boom")))
    assert client.post("/api/check", json={"draft": "d"}, headers=AUTH).status_code == 500
