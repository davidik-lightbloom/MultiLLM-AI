"""Regression tests for main.py's local-only mode handling.

Local-only mode's only provider is the CPU-bound trained TinyGPT model --
these guard against the two ways it previously broke silently in production
(see local_models.py and the bot_count-capping comments in main.py):
  1. `_resolve_request_providers` not finding/using the local model at all.
  2. Local-only requests running enough parallel CPU generations, at a high
     enough token budget, to blow past this function's wall-clock budget.

Requires INTERNAL_API_SECRET to be set before `main` is first imported (it's
read into a module-level constant at import time), so it's set here, at
module scope, before the `import main` below.

Import isolation: `main.py`, `local_models.py`, `ai_client.py`,
`token_optimizer.py`, and `prompt_router.py` all exist as a second,
vendored copy here (see local_models.py's "VENDORED COPY" docstring for
why) under the *same* module names as the repo-root originals that
tests/test_prompt_refiner.py etc. import. When the whole suite runs from
the repo root, whichever copy gets imported first wins the shared
`sys.modules` cache for every later bare `import local_models` -- so this
pops any root-cached entries, forces a fresh import from this directory,
then restores whatever was cached before. Without the restore, this file's
vendored `local_models` (whose trained-model files now really exist, see
the commit that added vercel-deployment/api/query-ensemble/models/) would
leak into tests/test_prompt_refiner.py's own inline `from local_models
import ...` calls, silently making its "model unavailable" fallback tests
exercise real generation instead.
"""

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
    from local_models import LocalTransformerProvider
finally:
    for _name in _SHARED_MODULE_NAMES:
        sys.modules.pop(_name, None)
    sys.modules.update(_saved_modules)

import pytest
from fastapi.testclient import TestClient

AUTH_HEADERS = {"x-internal-secret": os.environ["INTERNAL_API_SECRET"]}


@pytest.fixture(autouse=True)
def _direct_call_pool_default(request, monkeypatch):
    """The endpoint tests below drive the platform-provider path with a faked
    `main.providers`. Production is BYOK-only (QueryRequest/CheckRequest default
    to "byok_only"), so for these tests the default is flipped to the
    direct-call "pool_fallback". Tests marked `byok_default` keep the real one."""
    if request.node.get_closest_marker("byok_default"):
        yield
        return
    monkeypatch.setattr(main, "DEFAULT_KEY_POLICY", "pool_fallback")
    yield



def test_local_transformer_provider_default_token_budget_fits_timeout():
    """450 tokens (~68s measured) blows past both PROVIDER_TIMEOUT_SECONDS'
    max (55s) and this function's own maxDuration (60s, vercel.json) once
    candidate generation and synthesis both have to run. Don't silently
    raise this back up without re-reading the comment on this default."""
    assert LocalTransformerProvider().max_tokens <= 150


def test_build_provider_stack_excludes_local_model_by_default():
    """The local model only ever scored ~0.006 avg error on its own trained
    TinyScorer and is far rougher than a real provider's answer (see
    train/data/corpus.json) -- it must never round-robin into the default
    ensemble's bot/provider assignment and compete for "Best Answer" against
    genuine OpenAI/Gemini/Mistral/Groq responses. Only local_only=True may
    return it (see the next test)."""
    default_stack = main.build_provider_stack()
    assert "Local TinyGPT (from scratch)" not in {p.name for p in default_stack}


_ALL_PLATFORM_KEYS = {
    "OPENAI_API_KEY": "sk-or-v1-platform-openrouter",
    "GEMINI_API_KEY": "platform-gemini",
    "MISTRAL_API_KEY": "platform-mistral",
    "GROQ_API_KEY": "platform-groq",
}


def _platform_env(monkeypatch, **extra):
    """Only the platform keys named in _ALL_PLATFORM_KEYS (plus extras) exist."""
    for name in (
        "OPENAI_API_KEYS", "GEMINI_API_KEYS", "MISTRAL_API_KEYS", "GROQ_API_KEYS",
        "OPENAI_API_KEYS_FILE", "GEMINI_API_KEYS_FILE", "MISTRAL_API_KEYS_FILE", "GROQ_API_KEYS_FILE",
        "POOL_PROVIDERS",
    ):
        monkeypatch.delenv(name, raising=False)
    for name, value in {**_ALL_PLATFORM_KEYS, **extra}.items():
        monkeypatch.setenv(name, value)


def _family(provider):
    name = provider.name.lower()
    for fam in ("openrouter", "gemini", "mistral", "groq"):
        if fam in name:
            return fam
    return name


def test_pool_fallback_is_the_unchanged_default(monkeypatch):
    _platform_env(monkeypatch)
    stack = main.build_provider_stack()
    assert {_family(p) for p in stack} == {"openrouter", "gemini", "mistral", "groq"}


def test_pool_providers_narrows_only_the_platform_keys(monkeypatch):
    _platform_env(monkeypatch, POOL_PROVIDERS="openrouter, groq")
    assert {_family(p) for p in main.build_provider_stack()} == {"openrouter", "groq"}


def test_pool_providers_never_restricts_a_callers_own_keys(monkeypatch):
    _platform_env(monkeypatch, POOL_PROVIDERS="groq")
    stack = main.build_provider_stack(user_keys={"gemini": ["customer-gemini"]})
    assert {_family(p) for p in stack} == {"groq", "gemini"}


def test_byok_only_never_loads_platform_keys(monkeypatch):
    _platform_env(monkeypatch)
    assert main.build_provider_stack(key_policy="byok_only") == []
    stack = main.build_provider_stack(user_keys={"mistral": ["customer-mistral"]}, key_policy="byok_only")
    assert [_family(p) for p in stack] == ["mistral"]


def test_byok_only_request_without_keys_is_a_402_not_a_platform_answer(monkeypatch):
    _platform_env(monkeypatch)
    request = main.QueryRequest(prompt="hello", key_policy="byok_only")
    with pytest.raises(main.HTTPException) as exc:
        main._resolve_request_providers(request)
    assert exc.value.status_code == 402
    assert "No provider API keys" in exc.value.detail


@pytest.mark.byok_default
def test_a_request_that_names_no_key_policy_is_byok_only(monkeypatch):
    """BYOK is the default: even with platform keys in the environment, a
    request that doesn't ask for the pool never gets an answer from it."""
    _platform_env(monkeypatch)
    request = main.QueryRequest(prompt="hello")
    assert request.key_policy == "byok_only"
    with pytest.raises(main.HTTPException) as exc:
        main._resolve_request_providers(request)
    assert exc.value.status_code == 402
    own = main.QueryRequest(prompt="hello", provider_keys={"groq": ["customer-groq"]})
    assert [_family(p) for p in main._resolve_request_providers(own)] == ["groq"]


def test_byok_only_request_uses_just_the_callers_keys(monkeypatch):
    _platform_env(monkeypatch)
    request = main.QueryRequest(
        prompt="hello", key_policy="byok_only", provider_keys={"groq": ["customer-groq"]}
    )
    assert [_family(p) for p in main._resolve_request_providers(request)] == ["groq"]


def test_resolve_request_providers_uses_local_model_when_available():
    request = main.QueryRequest(prompt="hello", local_only=True)
    providers = main._resolve_request_providers(request)
    assert len(providers) == 1
    assert providers[0].name == "Local TinyGPT (from scratch)"


def test_query_endpoint_caps_bot_count_for_local_only(monkeypatch):
    captured = {}

    def fake_build_ensemble_answer(**kwargs):
        captured["bot_count"] = kwargs["bot_count"]
        return "answer", [], {}, None

    monkeypatch.setattr(main, "build_ensemble_answer", fake_build_ensemble_answer)
    client = TestClient(main.app)

    resp = client.post(
        "/api/query",
        json={"prompt": "hello", "local_only": True, "bot_count": 8},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 200
    # Requested 8, but local-only mode caps CPU-bound local generations to 2
    # regardless of what the caller asks for.
    assert captured["bot_count"] == 2


def test_query_endpoint_does_not_cap_bot_count_for_remote_providers(monkeypatch):
    captured = {}

    def fake_build_ensemble_answer(**kwargs):
        captured["bot_count"] = kwargs["bot_count"]
        return "answer", [], {}, None

    monkeypatch.setattr(main, "build_ensemble_answer", fake_build_ensemble_answer)
    monkeypatch.setattr(
        main,
        "providers",
        [type("FakeProvider", (), {"name": "Fake", "model": "fake-model", "size": lambda self: 1})()],
    )
    client = TestClient(main.app)

    resp = client.post(
        "/api/query",
        json={"prompt": "hello", "bot_count": 5},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 200
    assert captured["bot_count"] == 5


def test_query_endpoint_raises_bot_count_for_deep_mode(monkeypatch):
    """Phase 1 of the adaptive-hierarchy roadmap: deep mode's only lever
    today is a bigger ensemble, applied only when the caller didn't pin an
    explicit bot_count (see the matching comment in main.py)."""
    captured = {}

    def fake_build_ensemble_answer(**kwargs):
        captured["bot_count"] = kwargs["bot_count"]
        return "answer", [], {}, None

    monkeypatch.setattr(main, "build_ensemble_answer", fake_build_ensemble_answer)
    monkeypatch.setattr(
        main,
        "providers",
        [type("FakeProvider", (), {"name": "Fake", "model": "fake-model", "size": lambda self: 1})()],
    )
    client = TestClient(main.app)

    resp = client.post(
        "/api/query",
        json={"prompt": "hello", "mode": "deep"},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 200
    assert captured["bot_count"] == main.MAX_PARALLEL_BOTS


def test_query_endpoint_deep_mode_does_not_override_explicit_bot_count(monkeypatch):
    captured = {}

    def fake_build_ensemble_answer(**kwargs):
        captured["bot_count"] = kwargs["bot_count"]
        return "answer", [], {}, None

    monkeypatch.setattr(main, "build_ensemble_answer", fake_build_ensemble_answer)
    monkeypatch.setattr(
        main,
        "providers",
        [type("FakeProvider", (), {"name": "Fake", "model": "fake-model", "size": lambda self: 1})()],
    )
    client = TestClient(main.app)

    resp = client.post(
        "/api/query",
        json={"prompt": "hello", "mode": "deep", "bot_count": 3},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 200
    # An explicit bot_count is a deliberate choice -- deep mode must not
    # silently override it.
    assert captured["bot_count"] == 3


def test_query_endpoint_fast_mode_is_default_and_unaffected(monkeypatch):
    """No "mode" field at all must behave exactly as before this field
    existed: default bot_count, no forced deep_review, routing reports
    "fast"."""
    captured = {}

    def fake_build_ensemble_answer(**kwargs):
        captured["bot_count"] = kwargs["bot_count"]
        captured["deep_review"] = kwargs["deep_review"]
        return "answer", [], {}, None

    monkeypatch.setattr(main, "build_ensemble_answer", fake_build_ensemble_answer)
    monkeypatch.setattr(
        main,
        "providers",
        [type("FakeProvider", (), {"name": "Fake", "model": "fake-model", "size": lambda self: 1})()],
    )
    client = TestClient(main.app)

    resp = client.post(
        "/api/query",
        json={"prompt": "hello", "bot_count": 5},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 200
    assert captured["bot_count"] == 5
    assert captured["deep_review"] is False
    assert resp.json()["routing"]["mode"] == "fast"


def test_query_endpoint_deep_mode_alone_does_not_grant_deep_review(monkeypatch):
    """Regression test for a real bug found live in production: Deep Review
    is tier-gated entirely on the Next.js side (DEEP_REVIEW_PLANS) *before*
    request.deep_review is ever set to true, but route.ts forwards `mode` to
    every caller unconditionally regardless of plan (only the bot_count bump
    is meant to be ungated -- see route.ts's own comment). A previous version
    of this endpoint derived deep_review from `mode == "deep"` as "defense in
    depth," which actually meant any free-tier/anonymous caller could get the
    paid Deep Review feature for free just by setting mode="deep" -- there is
    no other enforcement point, so that was the actual security boundary, not
    a backstop for one. deep_review must depend solely on request.deep_review."""
    captured = {}

    def fake_build_ensemble_answer(**kwargs):
        captured["deep_review"] = kwargs["deep_review"]
        return "answer", [], {}, None

    monkeypatch.setattr(main, "build_ensemble_answer", fake_build_ensemble_answer)
    monkeypatch.setattr(
        main,
        "providers",
        [type("FakeProvider", (), {"name": "Fake", "model": "fake-model", "size": lambda self: 1})()],
    )
    client = TestClient(main.app)

    resp = client.post(
        "/api/query",
        json={"prompt": "hello", "mode": "deep"},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 200
    assert captured["deep_review"] is False
    assert resp.json()["routing"]["mode"] == "deep"


def test_query_endpoint_deep_mode_with_explicit_deep_review_still_works(monkeypatch):
    """A caller that's actually entitled (route.ts already set deep_review=true
    server-side after its own DEEP_REVIEW_PLANS check) must still get it
    alongside Deep mode's bot_count bump -- this isn't mode-gated, just
    confirming the two features compose correctly."""
    captured = {}

    def fake_build_ensemble_answer(**kwargs):
        captured["deep_review"] = kwargs["deep_review"]
        captured["bot_count"] = kwargs["bot_count"]
        return "answer", [], {}, None

    monkeypatch.setattr(main, "build_ensemble_answer", fake_build_ensemble_answer)
    monkeypatch.setattr(
        main,
        "providers",
        [type("FakeProvider", (), {"name": "Fake", "model": "fake-model", "size": lambda self: 1})()],
    )
    client = TestClient(main.app)

    resp = client.post(
        "/api/query",
        json={"prompt": "hello", "mode": "deep", "deep_review": True},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 200
    assert captured["deep_review"] is True
    assert captured["bot_count"] == main.MAX_PARALLEL_BOTS
    assert resp.json()["routing"]["mode"] == "deep"


# ---------------------------------------------------------------------------
# x-multillm-decision response header
# ---------------------------------------------------------------------------


def _fake_provider():
    return type("FakeProvider", (), {"name": "Fake", "model": "fake-model", "size": lambda self: 1})()


def test_query_endpoint_sets_the_decision_header(monkeypatch):
    """The routing decision rides in the body already, but a header survives
    into proxy/CDN/access logs that never record a body."""
    monkeypatch.setattr(main, "build_ensemble_answer", lambda **kw: ("answer", [], {}, None))
    monkeypatch.setattr(main, "providers", [_fake_provider()])
    client = TestClient(main.app)

    resp = client.post(
        "/api/query",
        json={"prompt": "why am I getting this traceback", "bot_count": 3},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 200
    decision = resp.headers["x-multillm-decision"]
    assert "mode=fast" in decision
    assert "bots=3" in decision
    assert "category=" in decision
    assert "confidence=" in decision
    # Must agree with the body rather than drifting from it.
    assert f"category={resp.json()['routing']['category']}" in decision


def test_decision_header_reports_deep_mode_and_its_raised_bot_count(monkeypatch):
    monkeypatch.setattr(main, "build_ensemble_answer", lambda **kw: ("answer", [], {}, None))
    monkeypatch.setattr(main, "providers", [_fake_provider()])
    client = TestClient(main.app)

    resp = client.post("/api/query", json={"prompt": "hello", "mode": "deep"}, headers=AUTH_HEADERS)

    assert resp.status_code == 200
    decision = resp.headers["x-multillm-decision"]
    assert "mode=deep" in decision
    assert f"bots={main.MAX_PARALLEL_BOTS}" in decision


def test_stream_endpoint_sets_the_decision_header(monkeypatch):
    """The streaming body is a token stream, so the header is the only place
    a log can learn how the query was routed."""
    monkeypatch.setattr(main, "build_ensemble_answer_stream", lambda **kw: iter(()))
    monkeypatch.setattr(main, "providers", [_fake_provider()])
    client = TestClient(main.app)

    with client.stream(
        "POST", "/api/query/stream", json={"prompt": "hello", "bot_count": 4}, headers=AUTH_HEADERS
    ) as resp:
        assert resp.status_code == 200
        decision = resp.headers["x-multillm-decision"]

    assert "mode=fast" in decision
    assert "bots=4" in decision
    # Classification happens inside the ensemble on the *refined* prompt,
    # after the header is already written -- so the stream header carries only
    # what's settled up front rather than a guess that could contradict the
    # final "done" event's routing.
    assert "category=" not in decision


def test_decision_header_is_single_line_ascii():
    # Header values must not carry control characters or stray separators, or
    # a provider name with a newline in it could split the response headers.
    value = main._decision_header(
        "fast",
        2,
        routing={"category": "co;de\nX", "confidence": 0.6},
        providers_used=["Google Gemini", "Local,TinyGPT"],
    )
    assert "\n" not in value and "\r" not in value
    assert all(32 <= ord(ch) < 127 for ch in value)
    assert "providers=Google Gemini+LocalTinyGPT" in value
    assert "category=codeX" in value


def test_decision_header_survives_a_non_numeric_confidence():
    value = main._decision_header("fast", 2, routing={"category": "code", "confidence": None})
    assert "confidence=?" in value


# --- providers_only (per-request provider allowlist) -------------------------

def _named_provider(name):
    return type("FakeProvider", (), {"name": name, "model": f"{name}-model", "size": lambda self: 1})()


def _stub_named_providers(monkeypatch, names):
    stack = [_named_provider(n) for n in names]
    monkeypatch.setattr(main, "providers", stack)
    return stack


def test_providers_only_keeps_only_matching_providers_case_insensitively(monkeypatch):
    _stub_named_providers(monkeypatch, ["Google Gemini", "Mistral", "Groq (OpenAI API)"])
    request = main.QueryRequest(prompt="hi", providers_only=["GEMINI", "groq"])

    resolved = main._resolve_request_providers(request)

    assert [p.name for p in resolved] == ["Google Gemini", "Groq (OpenAI API)"]


def test_providers_only_unset_or_empty_leaves_every_provider(monkeypatch):
    _stub_named_providers(monkeypatch, ["Google Gemini", "Mistral"])
    for value in (None, [], ["", "   "]):
        resolved = main._resolve_request_providers(main.QueryRequest(prompt="hi", providers_only=value))
        assert [p.name for p in resolved] == ["Google Gemini", "Mistral"], value


def test_providers_only_that_matches_nothing_is_a_400_not_a_silent_fallback(monkeypatch):
    _stub_named_providers(monkeypatch, ["Google Gemini", "Mistral"])
    called = {"ensemble": False}
    monkeypatch.setattr(main, "build_ensemble_answer", lambda **kw: called.update(ensemble=True))
    client = TestClient(main.app)

    resp = client.post(
        "/api/query",
        json={"prompt": "hello", "providers_only": ["openai"]},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 400
    detail = resp.json()["detail"]
    assert "openai" in detail
    # Tells the caller what IS configured, so the mistake is fixable.
    assert "Google Gemini" in detail and "Mistral" in detail
    assert called["ensemble"] is False  # no provider was ever called


def test_providers_only_that_matches_nothing_is_a_plain_400_on_the_stream_endpoint_too(monkeypatch):
    # The Next layer turns a 400 into INVALID_REQUEST, but only if the
    # rejection arrives as a normal HTTP response *before* any SSE starts.
    _stub_named_providers(monkeypatch, ["Google Gemini"])
    client = TestClient(main.app)

    resp = client.post(
        "/api/query/stream",
        json={"prompt": "hello", "providers_only": ["openai"]},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 400
    assert resp.headers["content-type"].startswith("application/json")


def test_providers_only_passes_only_the_filtered_providers_to_the_ensemble(monkeypatch):
    _stub_named_providers(monkeypatch, ["Google Gemini", "Mistral"])
    captured = {}

    def fake_build_ensemble_answer(**kwargs):
        captured["names"] = [p.name for p in kwargs["providers"]]
        return "answer", [], {}, None

    monkeypatch.setattr(main, "build_ensemble_answer", fake_build_ensemble_answer)
    client = TestClient(main.app)

    resp = client.post(
        "/api/query",
        json={"prompt": "hello", "providers_only": ["mistral"]},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 200
    assert captured["names"] == ["Mistral"]


def test_providers_only_is_ignored_in_local_only_mode(monkeypatch):
    # local_only builds its own single-provider stack; an allowlist that would
    # match nothing there must not turn into a 400.
    local = _named_provider("Local TinyGPT (from scratch)")
    monkeypatch.setattr(main, "build_provider_stack", lambda **kwargs: [local])
    request = main.QueryRequest(prompt="hi", local_only=True, providers_only=["openai"])

    assert main._resolve_request_providers(request) == [local]


def test_unenforced_cost_and_latency_fields_are_accepted_without_a_422(monkeypatch):
    _stub_named_providers(monkeypatch, ["Google Gemini"])
    monkeypatch.setattr(main, "build_ensemble_answer", lambda **kw: ("answer", [], {}, None))
    client = TestClient(main.app)

    resp = client.post(
        "/api/query",
        json={"prompt": "hello", "max_cost_usd": 0.01, "max_latency_ms": 5000},
        headers=AUTH_HEADERS,
    )

    assert resp.status_code == 200
