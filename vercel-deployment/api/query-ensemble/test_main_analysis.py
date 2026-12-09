"""The merge step's agreement analysis reaches the HTTP responses of both
endpoints. Import isolation mirrors test_main.py (see its docstring)."""

import json
import os
import sys
from pathlib import Path

os.environ.setdefault("INTERNAL_API_SECRET", "test-secret")

_DIR = str(Path(__file__).resolve().parent)
_NAMES = ("main", "local_models", "ai_client", "token_optimizer", "prompt_router", "ensemble_analysis")
_saved = {n: sys.modules.pop(n) for n in _NAMES if n in sys.modules}
if _DIR in sys.path:
    sys.path.remove(_DIR)
sys.path.insert(0, _DIR)
try:
    import main
finally:
    for _n in _NAMES:
        sys.modules.pop(_n, None)
    sys.modules.update(_saved)

import pytest
from fastapi.testclient import TestClient

HEADERS = {"x-internal-secret": os.environ["INTERNAL_API_SECRET"]}


@pytest.fixture(autouse=True)
def _direct_call_pool_default(monkeypatch):
    """Production defaults to "byok_only"; these tests fake `main.providers`
    (the platform path), so flip the default to the direct-call "pool_fallback"
    for their duration. See test_main.py."""
    monkeypatch.setattr(main, "DEFAULT_KEY_POLICY", "pool_fallback")
    yield
ANALYSIS = {"agreed": ["x"], "disputed": [], "agreement": 1.0}
FAKE_PROVIDERS = [type("P", (), {"name": "Fake", "model": "m", "size": lambda self: 1})()]


def _client(monkeypatch):
    monkeypatch.setattr(main, "providers", FAKE_PROVIDERS)
    return TestClient(main.app)


def test_json_endpoint_returns_analysis(monkeypatch):
    def fake(**kwargs):
        kwargs["analysis_out"].update(ANALYSIS)
        return "answer", [], {}, None

    monkeypatch.setattr(main, "build_ensemble_answer", fake)
    resp = _client(monkeypatch).post("/api/query", json={"prompt": "hi"}, headers=HEADERS)
    assert resp.status_code == 200
    assert resp.json()["analysis"] == ANALYSIS


def test_json_endpoint_analysis_is_null_when_absent(monkeypatch):
    monkeypatch.setattr(main, "build_ensemble_answer", lambda **kw: ("answer", [], {}, None))
    resp = _client(monkeypatch).post("/api/query", json={"prompt": "hi"}, headers=HEADERS)
    assert resp.json()["analysis"] is None


def test_stream_done_event_carries_analysis(monkeypatch):
    def fake_stream(**kwargs):
        yield {
            "event": "done",
            "answer": "answer",
            "candidates": [],
            "token_savings": {},
            "confidence_score": None,
            "analysis": ANALYSIS,
            "routing": {},
            "provider_failures": [],
        }

    monkeypatch.setattr(main, "build_ensemble_answer_stream", fake_stream)
    resp = _client(monkeypatch).post("/api/query/stream", json={"prompt": "hi"}, headers=HEADERS)
    events = [json.loads(line[5:]) for line in resp.text.split("\n\n") if line.startswith("data:")]
    done = next(e for e in events if e["event"] == "done")
    assert done["analysis"] == ANALYSIS
