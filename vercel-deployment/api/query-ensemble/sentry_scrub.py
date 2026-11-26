"""Sentry configuration for the ensemble service that keeps user data out of
error reports.

Why this exists: this service receives the user's prompt and, for users who
bring their own keys, their decrypted provider keys. Under Sentry's defaults an
unhandled error sends each stack frame's *local variables*, which include the
parsed request, so prompts and provider keys would reach a third party. The
internal service secret also travels in a request header. (Reproduced with
sentry-sdk 2.71 against a FastAPI endpoint; see test_sentry_scrub.py.)

Three layers, because no single one should be what stands between a secret and
the internet:

1. include_local_variables=False and max_request_body_size="never": the SDK
   never collects frame locals or request bodies in the first place.
2. send_default_pii=False: no cookies / user identifiers.
3. before_send=scrub_event: removes anything sensitive that still got attached
   (credential-like headers, bodies, query strings, and frame `vars`).

What none of this can do is clean free text: an exception message or a log line
is whatever the code wrote. Do not put prompts or keys in exception messages.
"""
import re
from typing import Any, Dict, Optional

# Header names (matched case-insensitively) to drop, plus anything that looks
# like a credential by name.
_SENSITIVE_HEADER = re.compile(
    r"^(authorization|cookie|set-cookie|proxy-authorization|x-internal-secret|x-api-key)$|token|secret|password|api[-_]?key",
    re.I,
)


def _strip_query(url: str) -> str:
    """Drop ?query and #fragment, keep scheme, host and path."""
    for sep in ("?", "#"):
        cut = url.find(sep)
        if cut != -1:
            url = url[:cut]
    return url


def scrub_event(event: Dict[str, Any], hint: Optional[Dict[str, Any]] = None) -> Dict[str, Any]:
    """Sentry `before_send`: strip sensitive data from an event in place and
    return it. Safe on events missing any of the sections it touches."""
    request = event.get("request")
    if isinstance(request, dict):
        for key in ("data", "cookies", "query_string"):
            request.pop(key, None)
        url = request.get("url")
        if isinstance(url, str):
            request["url"] = _strip_query(url)
        headers = request.get("headers")
        if isinstance(headers, dict):
            for name in list(headers):
                if _SENSITIVE_HEADER.search(str(name)):
                    del headers[name]

    exception = event.get("exception")
    values = exception.get("values") if isinstance(exception, dict) else None
    for value in values or []:
        stacktrace = value.get("stacktrace") if isinstance(value, dict) else None
        for frame in (stacktrace or {}).get("frames") or []:
            # Frame locals hold the parsed request body: prompt and provider keys.
            if isinstance(frame, dict):
                frame.pop("vars", None)

    breadcrumbs = event.get("breadcrumbs")
    crumbs = breadcrumbs.get("values") if isinstance(breadcrumbs, dict) else breadcrumbs
    for crumb in crumbs or []:
        data = crumb.get("data") if isinstance(crumb, dict) else None
        if isinstance(data, dict):
            for field in ("url", "from", "to"):
                if isinstance(data.get(field), str):
                    data[field] = _strip_query(data[field])

    return event


def sentry_options(dsn: str) -> Dict[str, Any]:
    """The keyword arguments main.py passes to sentry_sdk.init."""
    return {
        "dsn": dsn,
        "traces_sample_rate": 0,
        "include_local_variables": False,
        "max_request_body_size": "never",
        "send_default_pii": False,
        "before_send": scrub_event,
    }
