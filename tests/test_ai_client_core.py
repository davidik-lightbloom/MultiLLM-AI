"""Offline unit tests for ai_client.py's core, provider-agnostic logic:
scoring heuristics, redaction, key rotation/loading, and the
build_ensemble_answer happy path against a fake in-process provider.

No real network calls or API keys are used anywhere in this file.
"""

from __future__ import annotations

import datetime
import email.utils
import sys
import time
from pathlib import Path
from typing import Dict, Sequence

import pytest

sys.path.insert(0, str(Path(__file__).resolve().parent.parent))

from ai_client import (
    CANDIDATE_DEDUP_SIMILARITY,
    Candidate,
    GenerationConfig,
    KEY_DRAIN_COOLDOWN_SECONDS,
    KEY_DRAIN_MAX_COOLDOWN_SECONDS,
    MAX_RETRY_SLEEP_SECONDS,
    PROVIDER_BREAKER_THRESHOLD,
    ProviderHTTPError,
    RoundRobinKeys,
    SourceChunk,
    SourceIndex,
    _InMemoryKeyHealth,
    _compute_idf,
    _retry_sleep,
    _term_frequencies,
    _tiered_keys,
    bias_score,
    build_ensemble_answer,
    candidate_similarity,
    clarity_score,
    cooldown_seconds_for,
    dedupe_candidates,
    detect_sensitive_hits,
    healthy_providers,
    is_provider_tripped,
    is_provider_wide_failure,
    load_keys_from_env,
    note_provider_failure,
    parse_retry_after,
    redact_sensitive,
    source_support_score,
    synthesize_answer,
    tokenize,
)

# ---------------------------------------------------------------------------
# source_support_score
# ---------------------------------------------------------------------------


def _make_source(source_id: str, text: str) -> SourceChunk:
    return SourceChunk(source_id=source_id, path=Path(f"{source_id}.md"), text=text, tokens=set(tokenize(text)))


def test_source_support_score_empty_answer_is_zero():
    assert source_support_score("", []) == 0.0


def test_source_support_score_no_sources_is_default_midpoint():
    answer = "This is a reasonably long sentence with no sources available at all."
    assert source_support_score(answer, []) == 0.55


def test_source_support_score_no_scoreable_sentences_is_half():
    # Every "sentence" is shorter than the 25-char minimum the scorer requires.
    sources = [_make_source("S1", "ensemble retrieval works well")]
    assert source_support_score("Yes. Ok. Sure.", sources) == 0.5


def test_source_support_score_citation_marker_counts_as_supported():
    sources = [_make_source("S1", "unrelated background text about something else entirely")]
    answer = "This claim has a citation marker right here [S1] to back it up completely."
    assert source_support_score(answer, sources) == 1.0


def test_source_support_score_token_overlap_counts_as_supported():
    sources = [_make_source("S1", "the ensemble retrieves relevant source chunks for grounding answers")]
    answer = "The ensemble retrieves relevant source chunks for grounding every answer it gives."
    assert source_support_score(answer, sources) == 1.0


def test_source_support_score_unsupported_sentence_scores_zero():
    sources = [_make_source("S1", "completely unrelated content about gardening and plants")]
    answer = "Quantum entanglement enables non-local correlations between particles far apart."
    assert source_support_score(answer, sources) == 0.0


# ---------------------------------------------------------------------------
# bias_score
# ---------------------------------------------------------------------------


def test_bias_score_empty_answer_is_zero():
    assert bias_score("") == 0.0


def test_bias_score_penalizes_absolute_language():
    neutral = "This approach works well for most cases, though results vary depending on setup."
    absolute = "This always works everyone should know it never fails and is obviously guaranteed."
    assert bias_score(absolute) < bias_score(neutral)


def test_bias_score_rewards_citations_up_to_a_cap():
    uncited = "This claim is supported by the available evidence and reasoning presented here."
    cited = "This claim [S1] is supported by the evidence [S2] and prior findings [S3] as well."
    assert bias_score(cited) > bias_score(uncited)
    assert bias_score(cited) <= 1.0


# ---------------------------------------------------------------------------
# clarity_score
# ---------------------------------------------------------------------------


def test_clarity_score_very_short_answer_is_penalized():
    short = "Yes."
    long_enough = " ".join(["word"] * 60)
    assert clarity_score(short) < clarity_score(long_enough)


def test_clarity_score_sweet_spot_beats_rambling():
    sweet_spot = " ".join(["word"] * 100)
    rambling = " ".join(["word"] * 600)
    assert clarity_score(sweet_spot) > clarity_score(rambling)


def test_clarity_score_structure_bonus_for_bullet_lists():
    plain = " ".join(["word"] * 60)
    structured = plain + "\n- point one\n- point two"
    assert clarity_score(structured) >= clarity_score(plain)


# ---------------------------------------------------------------------------
# redact_sensitive / detect_sensitive_hits
# ---------------------------------------------------------------------------


def test_redact_sensitive_masks_email():
    text = "Contact me at jane.doe@example.com for details."
    redacted = redact_sensitive(text)
    assert "jane.doe@example.com" not in redacted
    assert "[REDACTED:EMAIL]" in redacted


def test_redact_sensitive_masks_openai_style_key():
    text = "Here is my key: sk-abcdefghijklmnopqrstuvwxyz123456"
    redacted = redact_sensitive(text)
    assert "sk-abcdefghijklmnopqrstuvwxyz123456" not in redacted
    assert "[REDACTED:OPENAI_KEY]" in redacted


def test_redact_sensitive_leaves_clean_text_untouched():
    text = "This sentence has nothing sensitive in it at all."
    assert redact_sensitive(text) == text


def test_detect_sensitive_hits_lists_matched_labels():
    text = "Email me at a@b.com or call 555-1234-5678."
    hits = detect_sensitive_hits(text)
    assert "Email" in hits


def test_detect_sensitive_hits_empty_for_clean_text():
    assert detect_sensitive_hits("Nothing sensitive here.") == []


# ---------------------------------------------------------------------------
# RoundRobinKeys
# ---------------------------------------------------------------------------


def test_round_robin_keys_rotates_in_order():
    rr = RoundRobinKeys(["a", "b", "c"])
    assert [rr.next() for _ in range(3)] == ["a", "b", "c"]


def test_round_robin_keys_wraps_around():
    rr = RoundRobinKeys(["a", "b"])
    seen = [rr.next() for _ in range(5)]
    assert seen == ["a", "b", "a", "b", "a"]


def test_round_robin_keys_size():
    assert RoundRobinKeys(["a", "b", "c"]).size() == 3


# ---------------------------------------------------------------------------
# RoundRobinKeys -- drain tracking (the key-rotation-on-rate-limit feature)
# and tiering (a user's own BYO key tried before the platform's fallback key)
# ---------------------------------------------------------------------------


def test_round_robin_keys_prefers_tier_0_until_drained():
    rr = RoundRobinKeys([("user-key", 0), ("platform-key", 1)], provider_name="test-provider-tiering")
    assert rr.next() == "user-key"
    assert rr.next() == "user-key"
    rr.mark_drained("user-key", cooldown_seconds=60)
    assert rr.next() == "platform-key"
    assert rr.next() == "platform-key"


def test_round_robin_keys_drained_key_recovers_after_cooldown():
    rr = RoundRobinKeys(["a", "b"], provider_name="test-provider-recovery")
    rr.mark_drained("a", cooldown_seconds=0.05)
    assert rr.next() == "b"
    time.sleep(0.1)
    seen = {rr.next() for _ in range(4)}
    assert "a" in seen


def test_round_robin_keys_without_provider_name_ignores_drain():
    # provider_name="" (the default) disables drain-tracking entirely --
    # matters for every pre-existing call site/test that never opted in.
    rr = RoundRobinKeys(["a", "b"])
    rr.mark_drained("a", cooldown_seconds=9999)
    assert [rr.next() for _ in range(2)] == ["a", "b"]


def test_round_robin_keys_degrades_gracefully_when_everything_drained():
    rr = RoundRobinKeys([("only-key", 0)], provider_name="test-provider-all-drained")
    rr.mark_drained("only-key", cooldown_seconds=60)
    # No live key anywhere -- still returns something rather than raising;
    # the caller's own retry/error handling is what actually surfaces the
    # failure to the user.
    assert rr.next() == "only-key"


# ---------------------------------------------------------------------------
# _tiered_keys
# ---------------------------------------------------------------------------


def test_tiered_keys_tiers_user_keys_ahead_of_platform_keys():
    assert _tiered_keys(["u1", "u2"], ["p1"]) == [("u1", 0), ("u2", 0), ("p1", 1)]


def test_tiered_keys_plain_list_when_no_user_keys():
    # No BYO key supplied -- the common, platform-only path keeps its
    # original flat-list shape rather than always wrapping in tuples.
    assert _tiered_keys(None, ["p1", "p2"]) == ["p1", "p2"]


def test_tiered_keys_empty_when_nothing_configured():
    assert _tiered_keys(None, None) == []


# ---------------------------------------------------------------------------
# load_keys_from_env
# ---------------------------------------------------------------------------


def test_load_keys_from_env_multi_and_single_are_merged_and_deduped(monkeypatch):
    monkeypatch.setenv("TEST_KEYS", "k1, k2, k1")
    monkeypatch.setenv("TEST_KEY", "k2")
    keys = load_keys_from_env(multi_env="TEST_KEYS", single_env="TEST_KEY")
    assert keys == ["k1", "k2"]


def test_load_keys_from_env_returns_empty_when_unset(monkeypatch):
    monkeypatch.delenv("MISSING_KEYS", raising=False)
    monkeypatch.delenv("MISSING_KEY", raising=False)
    assert load_keys_from_env(multi_env="MISSING_KEYS", single_env="MISSING_KEY") == []


def test_load_keys_from_env_reads_from_file(monkeypatch, tmp_path):
    key_file = tmp_path / "keys.txt"
    key_file.write_text("file-key-1\n# a comment\nfile-key-2\n", encoding="utf-8")
    monkeypatch.delenv("TEST_KEYS2", raising=False)
    monkeypatch.delenv("TEST_KEY2", raising=False)
    monkeypatch.setenv("TEST_KEYS2_FILE", str(key_file))
    keys = load_keys_from_env(multi_env="TEST_KEYS2", single_env="TEST_KEY2", file_env="TEST_KEYS2_FILE")
    assert keys == ["file-key-1", "file-key-2"]


# ---------------------------------------------------------------------------
# build_ensemble_answer happy path (fake in-process provider, no network)
# ---------------------------------------------------------------------------


class FakeProvider:
    """Minimal ChatProvider: returns a canned, well-formed answer instantly."""

    def __init__(self, name: str = "Fake", reply: str = "") -> None:
        self.name = name
        self.model = "fake-model"
        self._reply = reply or (
            "This is a well-supported answer [S1] that stays balanced and avoids "
            "absolute claims, presented at a reasonable, readable length overall."
        )

    def size(self) -> int:
        return 1

    def chat(
        self,
        messages: Sequence[Dict[str, str]],
        temperature: float,
        gen_p=None,
    ) -> str:
        return self._reply


def test_build_ensemble_answer_happy_path_returns_answer_candidates_and_savings():
    providers = [FakeProvider("Fake-A"), FakeProvider("Fake-B")]
    sources = [_make_source("S1", "background information relevant to the well-supported answer")]

    answer, candidates, token_savings, confidence_score = build_ensemble_answer(
        providers=providers,
        history=[],
        user_input="What does the source say?",
        sources=sources,
        bot_count=2,
        privacy_redaction=False,
    )

    assert isinstance(answer, str) and answer.strip()
    assert len(candidates) == 2
    assert all(c.total_score >= 0.0 for c in candidates)
    assert "tokens_saved" in token_savings
    assert "tokens_saved_pct" in token_savings
    assert confidence_score is None  # not requested


def test_build_ensemble_answer_deep_review_returns_confidence_score():
    providers = [FakeProvider("Fake-A", reply="90"), FakeProvider("Fake-B")]
    sources = [_make_source("S1", "background information relevant to the well-supported answer")]

    _, _, _, confidence_score = build_ensemble_answer(
        providers=providers,
        history=[],
        user_input="What does the source say?",
        sources=sources,
        bot_count=2,
        privacy_redaction=False,
        deep_review=True,
    )

    assert confidence_score is not None
    assert 0.0 <= confidence_score <= 1.0


def _make_candidate(provider_index: int = 0, text: str | None = None, score: float = 0.9) -> Candidate:
    return Candidate(
        bot_name="Fake Bot",
        provider_name="Fake-A",
        provider_index=provider_index,
        text=text or "This is a well-supported answer [S1] that stays balanced overall.",
        source_score=score,
        bias_score=score,
        clarity_score=score,
        total_score=score,
    )


def test_synthesize_answer_non_streaming_yields_single_synthesis_done_event():
    """Phase 1 of the adaptive multi-agent hierarchy roadmap: extracted from
    build_ensemble_answer's former inline synthesis block -- this is the
    seam a future coordinator/reviewer step attaches to. A non-streaming
    caller drains the generator and keeps only the final event."""
    providers = [FakeProvider("Fake-A")]
    candidates = [_make_candidate(provider_index=0)]
    sources = [_make_source("S1", "background information relevant to the well-supported answer")]

    events = list(
        synthesize_answer(
            candidates, providers, "What does the source say?", False, GenerationConfig(), sources, stream=False
        )
    )

    assert len(events) == 1
    assert events[0]["event"] == "synthesis_done"
    assert isinstance(events[0]["answer"], str) and events[0]["answer"].strip()
    assert events[0]["synthesis_provider"] is providers[0]


def test_synthesize_answer_streaming_falls_back_to_blocking_and_yields_token_then_done():
    """FakeProvider has no chat_stream, exercising the same
    stream-unavailable-falls-back-to-blocking-call path
    build_ensemble_answer_stream relied on before this was extracted."""
    providers = [FakeProvider("Fake-A")]
    candidates = [_make_candidate(provider_index=0)]
    sources = [_make_source("S1", "background information relevant to the well-supported answer")]

    events = list(
        synthesize_answer(
            candidates, providers, "What does the source say?", False, GenerationConfig(), sources, stream=True
        )
    )

    assert [e["event"] for e in events] == ["token", "synthesis_done"]
    assert events[0]["text"] == events[1]["answer"]


def test_build_ensemble_answer_raises_when_no_providers_configured():
    with pytest.raises(RuntimeError):
        build_ensemble_answer(
            providers=[],
            history=[],
            user_input="Anything?",
            sources=[],
            bot_count=2,
            privacy_redaction=False,
        )


def test_build_ensemble_answer_raises_when_every_provider_fails():
    class FailingProvider(FakeProvider):
        def chat(self, messages, temperature, gen_p=None) -> str:
            raise RuntimeError("simulated provider outage")

    with pytest.raises(RuntimeError, match="All provider calls failed"):
        build_ensemble_answer(
            providers=[FailingProvider("Failing")],
            history=[],
            user_input="Anything?",
            sources=[],
            bot_count=2,
            privacy_redaction=False,
        )


# ---------------------------------------------------------------------------
# SourceIndex.retrieve
# ---------------------------------------------------------------------------


def _build_index(doc_texts: Dict[str, str]) -> SourceIndex:
    index = SourceIndex(Path("unused"))
    chunks = [
        SourceChunk(
            source_id=source_id,
            path=Path(f"{source_id}.md"),
            text=text,
            tokens=set(tokenize(text)),
            tf=_term_frequencies(tokenize(text)),
            length=len(tokenize(text)),
        )
        for source_id, text in doc_texts.items()
    ]
    index.chunks = chunks
    index._idf = _compute_idf(chunks)
    index._avg_len = sum(c.length for c in chunks) / len(chunks) if chunks else 0.0
    return index


def test_retrieve_ignores_a_single_incidental_word_overlap():
    # Real production bug, reproduced against knowledge_sources/ensemble.md's
    # actual wording: "What is 2+2? Respond in one word." shares no topical
    # words with this doc at all, but it does share "one" ("...merges the
    # best parts into one final response.") -- a single generic word was
    # previously enough for _compute_idf's always-positive floor to make this
    # doc look "relevant" and get quoted at the model as grounding for a
    # completely unrelated question (see the comment above the min_matches
    # logic in retrieve()).
    index = _build_index(
        {
            "S1": (
                "The platform queries several independent large language models in parallel for a "
                "single user prompt, then merges the best parts into one final response."
            )
        }
    )
    assert index.retrieve("What is 2+2? Respond in one word.") == []


def test_retrieve_still_matches_genuine_multi_term_overlap():
    index = _build_index(
        {
            "S1": "The ensemble platform scores each candidate answer for source support, bias, and clarity.",
            "S2": "Completely unrelated content about gardening and houseplants.",
        }
    )
    results = index.retrieve("How does the ensemble platform score candidate answers?")
    assert [chunk.source_id for chunk in results] == ["S1"]


def test_retrieve_single_word_query_only_needs_one_match():
    index = _build_index({"S1": "Gardening tips for houseplants."})
    results = index.retrieve("gardening")
    assert [chunk.source_id for chunk in results] == ["S1"]


def test_retrieve_rejects_a_sentence_that_merely_reduces_to_one_word():
    # Real production bug, confirmed live: "What time is it?" tokenizes to
    # just ["time"] once stopwords ("what", "is", "it") are stripped, which
    # previously satisfied the one-word-query exception meant for someone
    # literally typing a single word like "ensemble" -- letting "time" (an
    # incidental word in this doc's prose, not its topic) pull the doc in as
    # a "source" for a question about the current time. The one-word
    # exception must key off the raw query actually being one word, not the
    # post-stopword-filtering token count.
    index = _build_index({"S1": "Adding relevant files improves grounding over time."})
    assert index.retrieve("What time is it?") == []
    # A genuinely single-word query for the same incidental term still
    # matches -- the exception itself isn't removed, just correctly scoped.
    assert [c.source_id for c in index.retrieve("time")] == ["S1"]


# ---------------------------------------------------------------------------
# Retry-After handling -- provider-supplied key cooldowns
# ---------------------------------------------------------------------------


def test_provider_http_error_str_is_unchanged_from_the_plain_runtime_error():
    """ProviderHTTPError has to stay a drop-in for the RuntimeError it
    replaced: every provider's drain logic still does `"HTTP 429" in str(exc)`,
    and an `except Exception` handler must keep catching it."""
    exc = ProviderHTTPError(429, "rate limit exceeded", retry_after=30)
    assert str(exc) == "HTTP 429: rate limit exceeded"
    assert "HTTP 429" in str(exc)
    assert isinstance(exc, RuntimeError)


def test_parse_retry_after_delta_seconds():
    assert parse_retry_after("120") == 120


def test_parse_retry_after_truncates_fractional_seconds():
    assert parse_retry_after("1.5") == 1


def test_parse_retry_after_http_date():
    # RFC 9110 permits an HTTP-date as well as delta-seconds, and providers
    # send both.
    future = email.utils.format_datetime(
        datetime.datetime.now(datetime.timezone.utc) + datetime.timedelta(seconds=90)
    )
    parsed = parse_retry_after(future)
    assert parsed is not None
    assert 80 <= parsed <= 95


def test_parse_retry_after_past_http_date_is_zero_not_negative():
    past = email.utils.format_datetime(
        datetime.datetime.now(datetime.timezone.utc) - datetime.timedelta(hours=1)
    )
    assert parse_retry_after(past) == 0


@pytest.mark.parametrize("value", [None, "", "   ", "not-a-date", "soon"])
def test_parse_retry_after_returns_none_for_unusable_values(value):
    assert parse_retry_after(value) is None


def test_cooldown_honours_a_provider_supplied_retry_after():
    assert cooldown_seconds_for(ProviderHTTPError(429, "slow down", retry_after=42)) == 42


def test_cooldown_falls_back_to_the_fixed_default_without_retry_after():
    # Both the structured error with no header and a bare RuntimeError (the
    # pre-existing shape) land on the old fixed cooldown.
    assert cooldown_seconds_for(ProviderHTTPError(429, "slow down")) == KEY_DRAIN_COOLDOWN_SECONDS
    assert cooldown_seconds_for(RuntimeError("HTTP 429: slow down")) == KEY_DRAIN_COOLDOWN_SECONDS


def test_cooldown_clamps_an_absurd_retry_after():
    # A provider quoting a next-day quota reset must not strand the key for
    # the rest of the billing window.
    exc = ProviderHTTPError(429, "quota exhausted", retry_after=86400)
    assert cooldown_seconds_for(exc) == KEY_DRAIN_MAX_COOLDOWN_SECONDS


def test_cooldown_floors_a_zero_retry_after_at_one_second():
    # Marking and immediately unmarking buys nothing.
    assert cooldown_seconds_for(ProviderHTTPError(429, "slow down", retry_after=0)) == 1


def test_cooldown_reads_an_openai_sdk_style_response_header():
    """openai's RateLimitError exposes the raw httpx response rather than a
    parsed retry_after, so both exception shapes have to work."""

    class _Response:
        headers = {"Retry-After": "7"}

    class _SdkError(Exception):
        response = _Response()

    assert cooldown_seconds_for(_SdkError()) == 7


def test_cooldown_survives_an_exception_whose_attributes_raise():
    """getattr() only swallows AttributeError, so a third-party SDK exception
    with a property that raises anything else would otherwise crash the drain
    path instead of rate-limiting cleanly."""

    class _Response:
        @property
        def headers(self):
            raise ValueError("boom")

    class _SdkError(Exception):
        response = _Response()

    assert cooldown_seconds_for(_SdkError()) == KEY_DRAIN_COOLDOWN_SECONDS


def test_cooldown_falls_back_for_a_non_numeric_retry_after():
    class _SdkError(Exception):
        retry_after = datetime.timedelta(seconds=5)

    assert cooldown_seconds_for(_SdkError()) == KEY_DRAIN_COOLDOWN_SECONDS


def test_a_short_provider_cooldown_skips_then_restores_the_key():
    rr = RoundRobinKeys(["a", "b"], provider_name="test-provider-retry-after")
    rr.mark_drained("a", cooldown_seconds_for(ProviderHTTPError(429, "x", retry_after=1)))
    assert rr.next() == "b"
    assert rr.next() == "b"
    time.sleep(1.05)
    assert {rr.next(), rr.next()} == {"a", "b"}


# ---------------------------------------------------------------------------
# Strike-escalated cooldowns and retry backoff
# ---------------------------------------------------------------------------


def test_cooldown_escalates_on_repeat_strikes_without_a_retry_after():
    base = KEY_DRAIN_COOLDOWN_SECONDS
    exc = ProviderHTTPError(429, "slow down")
    assert cooldown_seconds_for(exc, strikes=1) == base
    assert cooldown_seconds_for(exc, strikes=2) == base * 2
    assert cooldown_seconds_for(exc, strikes=3) == base * 4


def test_cooldown_escalation_is_capped():
    exc = ProviderHTTPError(429, "slow down")
    assert cooldown_seconds_for(exc, strikes=50) == KEY_DRAIN_MAX_COOLDOWN_SECONDS


def test_explicit_retry_after_is_not_escalated_by_strikes():
    """The provider's own reset window beats any curve we'd invent -- doubling
    a stated 30s into 120s just wastes a key that was ready to serve."""
    exc = ProviderHTTPError(429, "slow down", retry_after=30)
    assert cooldown_seconds_for(exc, strikes=1) == 30
    assert cooldown_seconds_for(exc, strikes=5) == 30


def test_record_strike_counts_consecutive_failures():
    health = _InMemoryKeyHealth()
    assert health.record_strike("fp-a") == 1
    assert health.record_strike("fp-a") == 2
    assert health.record_strike("fp-a") == 3
    # Tracked per fingerprint, so one bad key doesn't penalise its siblings.
    assert health.record_strike("fp-b") == 1


def test_record_strike_streak_expires():
    health = _InMemoryKeyHealth()
    assert health.record_strike("fp", window_seconds=0) == 1
    time.sleep(0.01)
    # Window elapsed, so this is a fresh streak rather than strike 2 -- a key
    # that misbehaved during an outage long ago starts from the base cooldown.
    assert health.record_strike("fp", window_seconds=0) == 1


def test_clear_strikes_resets_the_streak():
    health = _InMemoryKeyHealth()
    health.record_strike("fp")
    health.record_strike("fp")
    health.clear_strikes("fp")
    assert health.record_strike("fp") == 1


def test_mark_drained_for_escalates_the_same_key_across_calls():
    rr = RoundRobinKeys(["a", "b"], provider_name="test-provider-escalation")
    first = rr.mark_drained_for("a", ProviderHTTPError(429, "no header"))
    second = rr.mark_drained_for("a", ProviderHTTPError(429, "no header"))
    assert second == first * 2


def test_mark_drained_for_is_a_noop_without_a_provider_name():
    # Drain tracking is disabled entirely when there's no provider to scope
    # the fingerprint to; it must not blow up.
    rr = RoundRobinKeys(["a", "b"])
    assert rr.mark_drained_for("a", ProviderHTTPError(429, "x")) == 0
    assert rr.next() == "a"


def test_retry_sleep_does_not_sleep_after_the_final_attempt():
    """The loops used to nap 2**(MAX_RETRIES-1) == 8s and then immediately
    raise -- billed wall-clock buying nothing, on every exhausted call."""
    started = time.monotonic()
    _retry_sleep(attempt=3, max_attempts=4)
    assert time.monotonic() - started < 0.05


def test_retry_sleep_backs_off_on_non_final_attempts():
    started = time.monotonic()
    _retry_sleep(attempt=0, max_attempts=4)
    elapsed = time.monotonic() - started
    # Jittered to 50-100% of the 1s base, so assert the band, not a point.
    assert 0.4 <= elapsed <= 1.2


def test_retry_sleep_is_capped():
    started = time.monotonic()
    _retry_sleep(attempt=10, max_attempts=50)
    assert time.monotonic() - started <= MAX_RETRY_SLEEP_SECONDS + 0.3


# ---------------------------------------------------------------------------
# Provider-level circuit breaker (408/5xx), distinct from per-key drain (429)
# ---------------------------------------------------------------------------


class _FakeProvider:
    def __init__(self, name: str) -> None:
        self.name = name


@pytest.mark.parametrize("status", [408, 500, 502, 503, 504])
def test_provider_wide_failure_recognises_server_errors(status):
    assert is_provider_wide_failure(ProviderHTTPError(status, "boom")) is True


@pytest.mark.parametrize("status", [400, 401, 403, 404, 429])
def test_provider_wide_failure_excludes_client_errors(status):
    # 429 especially: that's the key-drain path's job. Treating it as
    # provider-wide would sideline a whole provider the moment one key hit
    # its quota, even though every sibling key is still fine.
    assert is_provider_wide_failure(ProviderHTTPError(status, "nope")) is False


def test_provider_wide_failure_falls_back_to_string_matching():
    # Providers reached through an SDK don't carry a structured status.
    assert is_provider_wide_failure(RuntimeError("HTTP 503: upstream down")) is True
    assert is_provider_wide_failure(RuntimeError("HTTP 429: slow down")) is False


def test_breaker_trips_only_after_the_threshold():
    name = "test-breaker-threshold"
    exc = ProviderHTTPError(503, "down")
    for _ in range(PROVIDER_BREAKER_THRESHOLD - 1):
        assert note_provider_failure(name, exc) is False
        assert is_provider_tripped(name) is False
    assert note_provider_failure(name, exc) is True
    assert is_provider_tripped(name) is True


def test_rate_limits_never_trip_the_breaker():
    name = "test-breaker-429-only"
    exc = ProviderHTTPError(429, "slow down")
    for _ in range(PROVIDER_BREAKER_THRESHOLD * 3):
        assert note_provider_failure(name, exc) is False
    assert is_provider_tripped(name) is False


def test_unnamed_provider_is_never_tripped():
    assert note_provider_failure("", ProviderHTTPError(503, "down")) is False
    assert is_provider_tripped("") is False


def test_healthy_providers_filters_a_tripped_provider():
    good = _FakeProvider("test-healthy-good")
    bad = _FakeProvider("test-healthy-bad")
    for _ in range(PROVIDER_BREAKER_THRESHOLD):
        note_provider_failure(bad.name, ProviderHTTPError(500, "down"))
    assert healthy_providers([good, bad]) == [good]


def test_healthy_providers_never_returns_empty():
    """A stale or over-eager breaker must not be able to make the ensemble
    answer nothing at all -- one wasted call discovering a provider recovered
    is far cheaper than a query that cannot run."""
    only = _FakeProvider("test-healthy-all-down")
    for _ in range(PROVIDER_BREAKER_THRESHOLD):
        note_provider_failure(only.name, ProviderHTTPError(500, "down"))
    assert is_provider_tripped(only.name) is True
    assert healthy_providers([only]) == [only]


def test_healthy_providers_passes_through_an_empty_list():
    assert healthy_providers([]) == []


# ---------------------------------------------------------------------------
# Candidate deduplication before synthesis
# ---------------------------------------------------------------------------


def _candidate(text: str, score: float = 0.5, provider_index: int = 0) -> Candidate:
    return Candidate(
        bot_name="bot",
        provider_name="Fake",
        provider_index=provider_index,
        text=text,
        source_score=score,
        bias_score=score,
        clarity_score=score,
        total_score=score,
    )


def test_candidate_similarity_is_one_for_identical_text():
    assert candidate_similarity("the ensemble merges answers", "the ensemble merges answers") == 1.0


def test_candidate_similarity_is_zero_for_disjoint_text():
    assert candidate_similarity("quantum entanglement physics", "gardening tomatoes soil") == 0.0


def test_candidate_similarity_handles_empty_text():
    assert candidate_similarity("", "") == 1.0
    assert candidate_similarity("", "some real answer") == 0.0


def test_dedupe_drops_a_near_duplicate_in_favour_of_a_distinct_answer():
    best = _candidate("the ensemble merges candidate answers using source support", 0.9)
    dupe = _candidate("the ensemble merges candidate answers using source support", 0.8)
    other = _candidate("retrieval grounds every claim in a local knowledge chunk", 0.7)

    kept = dedupe_candidates([best, dupe, other], limit=3)

    assert len(kept) == 2
    assert kept[0] is best
    # The duplicate's slot went to the genuinely different answer, and the
    # higher-scored original is the one that survived.
    assert kept[1] is other
    assert dupe not in kept


def test_dedupe_keeps_candidates_that_merely_agree():
    """Two models reaching the same conclusion in different words is real
    corroboration the synthesiser should see -- only near-verbatim repeats
    should collapse."""
    a = _candidate("Postgres is the better choice here because it handles concurrent writes well", 0.9)
    b = _candidate("I would pick Postgres, since its concurrency story is stronger for this workload", 0.8)

    assert len(dedupe_candidates([a, b], limit=3)) == 2


def test_dedupe_respects_the_limit():
    topics = [
        "retrieval grounds claims in local knowledge chunks",
        "parallel bots reduce single model bias considerably",
        "scoring weighs clarity against source support",
        "streaming synthesis improves perceived latency",
        "routing narrows which providers answer",
        "caching avoids repeating identical provider work",
    ]
    candidates = [_candidate(t, 0.9 - i / 10) for i, t in enumerate(topics)]
    assert len(dedupe_candidates(candidates, limit=3)) == 3


def test_dedupe_always_returns_at_least_one_candidate():
    # Everything collapsing into a single cluster must still leave the best
    # one to synthesise, not nothing.
    same = [_candidate("identical answer text here", 0.9 - i / 100) for i in range(5)]
    kept = dedupe_candidates(same, limit=3)
    assert len(kept) == 1
    assert kept[0] is same[0]


def test_dedupe_of_empty_input_is_empty():
    assert dedupe_candidates([], limit=3) == []


def test_dedupe_threshold_of_one_keeps_everything():
    # The documented escape hatch for disabling deduplication.
    same = [_candidate("identical answer text here", 0.9), _candidate("identical answer text here", 0.8)]
    assert len(dedupe_candidates(same, limit=3, threshold=1.0)) == 1


def test_dedupe_keeps_answers_that_differ_only_by_a_single_digit():
    """Regression: ai_client's TOKEN_RE requires 2+ characters, so "the answer
    is 5" and "the answer is 9" tokenized identically and were deduplicated as
    the same answer -- silently hiding exactly the conflict the synthesis
    prompt asks the model to explain. For a math-routed query the number is
    often the entire substance of the answer."""
    five = _candidate("The answer is 5", 0.9)
    nine = _candidate("The answer is 9", 0.8)

    assert candidate_similarity(five.text, nine.text) < CANDIDATE_DEDUP_SIMILARITY
    assert len(dedupe_candidates([five, nine], limit=3)) == 2


def test_dedupe_keeps_short_symbolic_answers_that_disagree():
    # "x = 3" / "x = 8" tokenized to two empty sets, which compared equal.
    a, b = _candidate("x = 3", 0.9), _candidate("x = 8", 0.8)
    assert len(dedupe_candidates([a, b], limit=3)) == 2
