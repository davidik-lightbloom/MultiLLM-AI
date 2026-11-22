#!/usr/bin/env python3
"""Post-deploy smoke check for a live MultiLLM URL.

    npm run smoke -- https://your-site.example
    npm run smoke -- https://your-site.example --query
    MULTILLM_API_KEY=mllm_... npm run smoke -- https://your-site.example --query

By default it only makes requests that cost nothing: page loads, the sitemap,
security headers, GET /v1/models (proves the /v1 rewrite is deployed), the
provider list, and two requests that are rejected before any provider is
called. Pass --query to also send ONE real question (about four provider calls
plus a synthesis call, so a fraction of a cent) and check the answer.

With an API key in the MULTILLM_API_KEY environment variable it additionally
checks the signed-in paths that no local test can reach: the query is saved
(query_id comes back), it can be read back by id, and it appears in the
history list. The key is read from the environment only, never printed and
never accepted as an argument (arguments end up in shell history).

Exit status is 0 only if every check passed. Checks that cannot be decided
(for example the provider list on a deployment that does not expose it) are
reported as INFO, not as passes.
"""
import argparse
import json
import os
import re
import sys
import urllib.error
import urllib.parse
import urllib.request

results = []


def check(name, ok, detail=""):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


def info(msg):
    print("INFO " + msg)


class Client:
    def __init__(self, base, api_key=None):
        self.base = base.rstrip("/")
        self.api_key = api_key

    def request(self, method, path, body=None, timeout=120, auth=False):
        headers = {"user-agent": "multillm-smoke/1"}
        data = None
        if body is not None:
            data = json.dumps(body).encode()
            headers["content-type"] = "application/json"
        if auth and self.api_key:
            headers["authorization"] = f"Bearer {self.api_key}"
        req = urllib.request.Request(self.base + path, data=data, headers=headers, method=method)
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, {k.lower(): v for k, v in r.headers.items()}, r.read().decode("utf-8", "replace")
        except urllib.error.HTTPError as e:
            return e.code, {k.lower(): v for k, v in e.headers.items()}, e.read().decode("utf-8", "replace")

    def json(self, *args, **kwargs):
        status, headers, text = self.request(*args, **kwargs)
        try:
            return status, headers, json.loads(text)
        except json.JSONDecodeError:
            return status, headers, {}


def run(base, do_query, api_key):
    c = Client(base, api_key)
    host = urllib.parse.urlparse(c.base).netloc

    print(f"\nChecking {c.base}\n")

    # Pages -----------------------------------------------------------------
    for path in ("/", "/docs", "/docs/openai-compat", "/docs/history", "/tools", "/tools/fact-check", "/pricing"):
        s, _, text = c.request("GET", path)
        check(f"GET {path} -> 200", s == 200, s)
    s, _, text = c.request("GET", "/")
    check("home page has its headline in the HTML", "One answer from several models" in text)
    s, _, _ = c.request("GET", "/tools/not-a-real-tool")
    check("an unknown tool is a 404", s == 404, s)

    # Crawlers ----------------------------------------------------------------
    s, _, _ = c.request("GET", "/robots.txt")
    check("GET /robots.txt -> 200", s == 200, s)
    s, _, sitemap = c.request("GET", "/sitemap.xml")
    locs = re.findall(r"<loc>\s*([^<\s]+)\s*</loc>", sitemap)
    check("sitemap lists pages", s == 200 and len(locs) >= 5, f"{len(locs)} urls")
    # Google discards sitemap entries on a different host than the sitemap
    # itself; that was a real bug here once (see lib/siteUrl.ts).
    other = sorted({urllib.parse.urlparse(u).netloc for u in locs} - {host})
    check("every sitemap URL is on this site's host", not other, f"other hosts: {other}" if other else host)

    # Headers -----------------------------------------------------------------
    s, h, _ = c.request("GET", "/")
    check("Strict-Transport-Security header set", "strict-transport-security" in h)
    check("X-Content-Type-Options: nosniff", h.get("x-content-type-options", "").lower() == "nosniff")

    # OpenAI-compatible surface -----------------------------------------------
    s, h, d = c.json("GET", "/v1/models")
    ids = [m.get("id") for m in d.get("data", [])] if isinstance(d, dict) else []
    check("GET /v1/models (the /v1 rewrite is deployed)", s == 200 and "multillm/fast" in ids, s)
    s, h, d = c.json("POST", "/v1/chat/completions", {"model": "multillm/fast", "messages": []})
    check("POST /v1/chat/completions with no messages -> 400 (costs nothing)", s == 400, s)

    # Providers ---------------------------------------------------------------
    s, h, d = c.json("GET", "/api/query")
    if s == 200 and isinstance(d, dict) and d.get("_source") == "python-ensemble":
        models = d.get("models") or []
        info(f"{len(models)} provider line(s) reported by the ensemble:")
        for line in models:
            print("       " + str(line))
        check("the Python ensemble is reachable", True)
        check("at least one provider is configured", len(models) >= 1, f"{len(models)}")
    else:
        check("the Python ensemble is reachable", False, f"status {s}, source {d.get('_source') if isinstance(d, dict) else None}")

    # Rejected before any provider is called ------------------------------------
    s, h, d = c.json("POST", "/api/query", {"prompt": "smoke test", "providers_only": ["no-such-provider-xyz"]})
    check(
        "providers_only that matches nothing -> 400 INVALID_REQUEST (not a 503)",
        s == 400 and d.get("code") == "INVALID_REQUEST",
        f"{s} {d.get('code')}",
    )

    # One real query, only on request -------------------------------------------
    if not do_query:
        info("Skipping the real query. Re-run with --query to send one (a fraction of a cent).")
    else:
        print("\nSending ONE real query ...\n")
        s, h, d = c.json("POST", "/api/query", {"prompt": "Reply with the single word: ok", "mode": "fast"}, auth=True)
        check("POST /api/query -> 200", s == 200, f"{s} {d.get('error', '') if isinstance(d, dict) else ''}")
        if s == 200:
            cands = d.get("_candidates") or []
            check("got a non-empty answer", bool(d.get("answer")))
            check("got candidates", len(cands) >= 1, f"{len(cands)}")
            used = (d.get("metrics") or {}).get("providers_used")
            info(f"providers that answered: {used}; latency {(d.get('metrics') or {}).get('latency_s')}s")
            failures = d.get("provider_failures") or []
            check("no provider failures", not failures, failures)
            check("routing decision header present", "x-multillm-decision" in h)

            if api_key:
                qid = d.get("query_id")
                check("the query was saved (query_id returned)", bool(qid), qid)
                check("x-multillm-query-id header matches", h.get("x-multillm-query-id") == qid)
                if qid:
                    s2, _, one = c.json("GET", f"/api/queries/{qid}", auth=True)
                    check("GET /api/queries/{id} reads it back", s2 == 200 and one.get("id") == qid, s2)
                    check("the read-back has the candidates", len(one.get("candidates", [])) == len(cands), f"{len(one.get('candidates', []))}")
                    s3, _, lst = c.json("GET", "/api/queries?limit=5", auth=True)
                    check("it appears in GET /api/queries", s3 == 200 and any(q.get("id") == qid for q in lst.get("queries", [])), s3)
                    s4, _, _ = c.request("GET", "/api/queries/00000000-0000-4000-8000-000000000000", auth=True)
                    check("an unknown id is a 404", s4 == 404, s4)
                    s5, _, _ = c.request("GET", f"/api/queries/{qid}")
                    check("the same id WITHOUT the key is refused (401)", s5 == 401, s5)
            else:
                info("No MULTILLM_API_KEY set: skipped the saved-history checks.")


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("url", help="base URL of the deployment, e.g. https://www.multillm.link")
    ap.add_argument("--query", action="store_true", help="also send one real query (costs a fraction of a cent)")
    args = ap.parse_args()

    if not re.match(r"^https?://", args.url):
        print("The URL must start with http:// or https://")
        return 2
    api_key = os.environ.get("MULTILLM_API_KEY") or None
    if api_key and not api_key.startswith("mllm_"):
        print("MULTILLM_API_KEY does not look like a MultiLLM key (expected it to start with mllm_). Not using it.")
        api_key = None
    if api_key and not args.query:
        info("MULTILLM_API_KEY is set but --query was not: the key is only used with --query.")

    try:
        run(args.url, args.query, api_key)
    except Exception as exc:  # noqa: BLE001 - a network failure is a failed smoke check
        print(f"\nCould not complete the checks: {exc}")
        return 2

    print(f"\n{sum(results)}/{len(results)} checks passed")
    return 0 if results and all(results) else 1


if __name__ == "__main__":
    sys.exit(main())
