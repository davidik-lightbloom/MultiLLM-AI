"""Tests for sentry_scrub: the unit behaviour of the scrubber, plus an
end-to-end regression test that drives the REAL sentry-sdk with a FastAPI
endpoint that raises, and checks that no prompt or key reaches the event."""
import json
import sys
from pathlib import Path

import pytest

_DIR = str(Path(__file__).resolve().parent)
if _DIR not in sys.path:
    sys.path.insert(0, _DIR)

import sentry_sdk  # noqa: E402
from fastapi import FastAPI  # noqa: E402
from fastapi.testclient import TestClient  # noqa: E402
from pydantic import BaseModel  # noqa: E402

from sentry_scrub import scrub_event, sentry_options  # noqa: E402

PROMPT = "MY-PRIVATE-PROMPT-TEXT"
BYO_KEY = "sk-FAKE-BYO-KEY-12345"
INTERNAL_SECRET = "FAKE-INTERNAL-SECRET"
API_KEY = "mllm_FAKE_API_KEY"


# --- unit behaviour --------------------------------------------------------------

def test_scrub_removes_body_cookies_and_query_string():
    event = {
        "request": {
            "url": "https://svc.example/api/query?q=private&x=1#frag",
            "query_string": "q=private",
            "cookies": {"sb": "1"},
            "data": {"prompt": PROMPT},
        }
    }
    out = scrub_event(event)
    assert out is event
    assert out["request"] == {"url": "https://svc.example/api/query"}


def test_scrub_drops_credential_headers_any_case_and_keeps_harmless_ones():
    event = {
        "request": {
            "headers": {
                "Authorization": "Bearer x",
                "authorization": "Bearer x",
                "Cookie": "a=b",
                "X-Internal-Secret": INTERNAL_SECRET,
                "x-api-key": "k",
                "x-some-token": "t",
                "X-Session-Secret": "s",
                "user-agent": "curl/8",
                "content-type": "application/json",
                "x-request-id": "r1",
            }
        }
    }
    scrub_event(event)
    assert sorted(event["request"]["headers"]) == ["content-type", "user-agent", "x-request-id"]


def test_scrub_removes_frame_locals_but_keeps_the_rest_of_the_stack():
    event = {
        "exception": {
            "values": [
                {
                    "type": "RuntimeError",
                    "value": "boom",
                    "stacktrace": {
                        "frames": [
                            {"filename": "a.py", "lineno": 3, "vars": {"body": {"prompt": PROMPT}}},
                            {"filename": "b.py", "lineno": 9},
                        ]
                    },
                }
            ]
        }
    }
    scrub_event(event)
    frames = event["exception"]["values"][0]["stacktrace"]["frames"]
    assert frames == [{"filename": "a.py", "lineno": 3}, {"filename": "b.py", "lineno": 9}]
    assert event["exception"]["values"][0]["value"] == "boom"


def test_scrub_strips_breadcrumb_query_strings_in_both_shapes():
    crumb = {"data": {"url": "/a?q=secret", "method": "GET"}}
    as_list = scrub_event({"breadcrumbs": [crumb]})
    assert as_list["breadcrumbs"][0]["data"] == {"url": "/a", "method": "GET"}
    as_values = scrub_event({"breadcrumbs": {"values": [{"data": {"from": "/x?y=1", "to": "/z?w=2"}}]}})
    assert as_values["breadcrumbs"]["values"][0]["data"] == {"from": "/x", "to": "/z"}


@pytest.mark.parametrize(
    "event",
    [{}, {"request": None}, {"request": {}}, {"exception": {}}, {"exception": {"values": None}},
     {"exception": {"values": [None, {"stacktrace": None}]}}, {"breadcrumbs": None}, {"message": "m"}],
)
def test_scrub_tolerates_events_missing_any_section(event):
    assert scrub_event(event) is event


def test_options_switch_off_locals_bodies_and_pii_and_attach_the_scrubber():
    options = sentry_options("http://k@example.com/1")
    assert options["dsn"] == "http://k@example.com/1"
    assert options["include_local_variables"] is False
    assert options["max_request_body_size"] == "never"
    assert options["send_default_pii"] is False
    assert options["traces_sample_rate"] == 0
    assert options["before_send"] is scrub_event


# --- end to end with the real SDK ---------------------------------------------------

class _Body(BaseModel):
    prompt: str
    provider_keys: dict


def _capture_failing_request(options):
    """Runs a FastAPI endpoint that raises, with the real SDK configured by
    `options` and a local capture transport, and returns the events it would
    have sent."""
    events = []
    sentry_sdk.init(**{**options, "dsn": "http://public@127.0.0.1:9/1", "transport": events.append})
    try:
        app = FastAPI()

        @app.post("/boom")
        def boom(body: _Body):
            parsed = body  # a local the SDK would capture by default
            raise RuntimeError("provider call failed")

        TestClient(app, raise_server_exceptions=False).post(
            "/boom",
            json={"prompt": PROMPT, "provider_keys": {"openai": [BYO_KEY]}},
            headers={"x-internal-secret": INTERNAL_SECRET, "authorization": f"Bearer {API_KEY}"},
        )
        sentry_sdk.flush()
    finally:
        sentry_sdk.init()  # back to disabled so other tests are unaffected
    return events


def test_real_sdk_baseline_does_leak_without_the_hardening():
    """Guards the premise of this module: Sentry's defaults DO put the prompt and
    key in the event. If this ever stops being true the hardening may be moot."""
    events = _capture_failing_request({"traces_sample_rate": 0})
    blob = json.dumps(events, default=str)
    assert len(events) == 1
    assert PROMPT in blob and BYO_KEY in blob and INTERNAL_SECRET in blob


def test_real_sdk_with_our_options_sends_no_prompt_key_or_secret():
    options = sentry_options("http://public@127.0.0.1:9/1")
    events = _capture_failing_request(options)
    assert len(events) == 1, "the error itself must still be reported"
    blob = json.dumps(events, default=str)
    for needle in (PROMPT, BYO_KEY, INTERNAL_SECRET, API_KEY):
        assert needle not in blob, f"{needle} leaked into the Sentry event"
    # ...while the report stays useful: the exception and where it happened.
    exc = events[0]["exception"]["values"][0]
    assert exc["type"] == "RuntimeError" and exc["value"] == "provider call failed"
    assert exc["stacktrace"]["frames"]


def test_the_scrubber_alone_is_enough_even_if_the_sdk_options_regress():
    """Defence in depth: with locals and bodies switched back ON, before_send must
    still keep every secret out."""
    options = sentry_options("http://public@127.0.0.1:9/1")
    options["include_local_variables"] = True
    options["max_request_body_size"] = "always"
    events = _capture_failing_request(options)
    blob = json.dumps(events, default=str)
    assert len(events) == 1
    for needle in (PROMPT, BYO_KEY, INTERNAL_SECRET, API_KEY):
        assert needle not in blob, f"{needle} leaked past the scrubber"
