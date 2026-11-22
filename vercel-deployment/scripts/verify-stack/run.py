#!/usr/bin/env python3
"""End-to-end check of the MultiLLM API surface across the real stack, at zero
cost and without any real API keys.

    npm run verify:stack

It starts three local processes, runs the checks below against them, then stops
everything (also on Ctrl-C or failure):

    stub LLM  ->  real Python ensemble (api/query-ensemble)  ->  real Next.js app

so /api/query, streaming, /v1/chat/completions, /v1/models and the
providers_only constraint are exercised through the same code and the same
HTTP hops as production, with the stub standing in for OpenAI/Gemini/Mistral/Groq.

What it does NOT cover: anything that needs Supabase (saving to history, the
history endpoints, credits) -- the app runs in demo mode -- and real provider
behaviour. Those need a real account and keys.

Safety: the child processes get a scrubbed environment, and every real
provider key variable is forced to empty. The ensemble also reads a .env file
from its own folder for keys not already set, which is why empties are set
rather than just removing variables. Before any query is sent, the harness
asks the ensemble which providers it loaded and aborts unless only the stub is
configured, so a stray real key can never be spent by this tool.

Options: --next-port, --ensemble-port, --stub-port (defaults 3123, 8765, 8791).
Exit status is 0 only if every check passed.
"""
import argparse
import json
import os
import re
import shutil
import signal
import socket
import subprocess
import sys
import tempfile
import time
import urllib.error
import urllib.request
from pathlib import Path

HERE = Path(__file__).resolve().parent
APP_ROOT = HERE.parents[1]  # vercel-deployment/
ENSEMBLE_DIR = APP_ROOT / "api" / "query-ensemble"

INTERNAL_SECRET = "verify-stack-local-only"  # dummy; only shared between the child processes
STUB_PROVIDER_NAME = "OpenAI-compatible"  # how ai_client.py names the OpenAI-protocol provider

# Environment variables dropped from the children entirely.
SCRUB = re.compile(
    r"(API_KEY|API_KEYS|KEYS_FILE|SECRET|TOKEN|SERVICE_ROLE|SUPABASE|SENTRY|DSN|UPSTASH|^KV_|RESEND|ENCRYPTION)", re.I
)
# Every provider key variable the ensemble understands, forced to empty so its
# .env fallback (which only fills keys that are absent) cannot supply a real one.
PROVIDER_KEY_VARS = [
    f"{p}_{suffix}"
    for p in ("OPENAI", "GEMINI", "MISTRAL", "GROQ", "OPENROUTER")
    for suffix in ("API_KEY", "API_KEYS", "API_KEYS_FILE")
]


def base_env() -> dict:
    return {k: v for k, v in os.environ.items() if not SCRUB.search(k)}


def port_in_use(port: int) -> bool:
    with socket.socket() as s:
        s.settimeout(0.5)
        return s.connect_ex(("127.0.0.1", port)) == 0


class Procs:
    """Starts child processes and guarantees they are stopped."""

    def __init__(self):
        self.items = []  # (name, Popen, logfile)
        self.logdir = Path(tempfile.mkdtemp(prefix="verify-stack-"))

    def start(self, name, cmd, cwd, env):
        log = open(self.logdir / f"{name}.log", "w")
        kwargs = {"cwd": str(cwd), "env": env, "stdout": log, "stderr": subprocess.STDOUT}
        if os.name == "nt":
            kwargs["creationflags"] = subprocess.CREATE_NEW_PROCESS_GROUP
        else:
            kwargs["start_new_session"] = True
        proc = subprocess.Popen(cmd, **kwargs)
        self.items.append((name, proc, log))
        return proc

    def stop_all(self):
        for name, proc, log in reversed(self.items):
            if proc.poll() is None:
                if os.name == "nt":
                    # /T: the whole tree, since npx spawns node which spawns the server.
                    subprocess.run(["taskkill", "/PID", str(proc.pid), "/T", "/F"], capture_output=True)
                else:
                    try:
                        os.killpg(os.getpgid(proc.pid), signal.SIGTERM)
                    except ProcessLookupError:
                        pass
            log.close()

    def tail(self, name, lines=15):
        path = self.logdir / f"{name}.log"
        try:
            return "\n".join(path.read_text(errors="replace").splitlines()[-lines:])
        except OSError:
            return "(no log)"


def wait_for(url, timeout, procs, name):
    deadline = time.time() + timeout
    while time.time() < deadline:
        try:
            with urllib.request.urlopen(url, timeout=3):
                return
        except Exception:
            time.sleep(0.5)
    raise RuntimeError(f"{name} did not become ready at {url} within {timeout}s.\n--- {name} log:\n{procs.tail(name)}")


# --- the checks --------------------------------------------------------------

results = []


def check(name, ok, detail=""):
    results.append(bool(ok))
    print(("PASS " if ok else "FAIL ") + name + (f"  [{detail}]" if detail else ""))


def make_http(base):
    def post(path, body, timeout=180):
        req = urllib.request.Request(
            base + path, data=json.dumps(body).encode(), headers={"content-type": "application/json"}, method="POST"
        )
        try:
            with urllib.request.urlopen(req, timeout=timeout) as r:
                return r.status, {k.lower(): v for k, v in r.headers.items()}, r.read().decode()
        except urllib.error.HTTPError as e:
            return e.code, {k.lower(): v for k, v in e.headers.items()}, e.read().decode()

    def get(path):
        with urllib.request.urlopen(base + path, timeout=60) as r:
            return r.status, r.read().decode()

    return post, get


def sse_events(text):
    out = []
    for block in text.split("\n\n"):
        line = next((l for l in block.split("\n") if l.startswith("data:")), None)
        if line:
            payload = line[5:].strip()
            out.append(payload if payload == "[DONE]" else json.loads(payload))
    return out


def is_event(e, kind):
    return isinstance(e, dict) and e.get("event") == kind


def run_checks(base):
    post, get = make_http(base)

    # /api/query (JSON)
    s, h, b = post("/api/query", {"prompt": "Compare REST and gRPC"})
    d = json.loads(b)
    check("POST /api/query -> 200", s == 200, s)
    check("has a merged answer", bool(d.get("answer")))
    cands = d.get("_candidates") or []
    check("returns candidates", len(cands) >= 1, f"{len(cands)} candidates")
    need = {"bot_name", "provider_name", "source_score", "bias_score", "clarity_score", "total_score", "text"}
    check("candidate fields match what the UI panel reads", bool(cands) and need <= set(cands[0]))
    check("x-multillm-decision header present", "x-multillm-decision" in h)
    check("provider_failures is a list", isinstance(d.get("provider_failures"), list))
    check("query_id is null for an anonymous request", d.get("query_id") is None)
    check("no x-multillm-query-id header when unsaved", "x-multillm-query-id" not in h)

    # /api/query (streaming)
    s, h, b = post("/api/query", {"prompt": "Compare REST and gRPC", "stream": True})
    ev = sse_events(b)
    done = next((e for e in ev if is_event(e, "done")), None)
    check("stream -> 200 text/event-stream", s == 200 and "text/event-stream" in h.get("content-type", ""), s)
    check("stream has status and token events", any(is_event(e, "status") for e in ev) and any(is_event(e, "token") for e in ev))
    check("stream ends with a done event carrying candidates", bool(done) and len(done.get("candidates", [])) >= 1)
    check("done event has routing and provider_failures", bool(done) and "routing" in done and "provider_failures" in done)

    # providers_only
    s, h, b = post("/api/query", {"prompt": "hi", "providers_only": ["openai"]})
    check("providers_only matching -> 200", s == 200, s)
    s, h, b = post("/api/query", {"prompt": "hi", "providers_only": ["gemini"]})
    d = json.loads(b)
    check("providers_only no match -> 400 INVALID_REQUEST (not 503)", s == 400 and d.get("code") == "INVALID_REQUEST", f"{s} {d.get('code')}")
    check("400 message names what is configured", STUB_PROVIDER_NAME in d.get("error", ""))
    s, h, b = post("/api/query", {"prompt": "hi", "providers_only": ["gemini"], "stream": True})
    check("providers_only no match on the stream -> plain 400 JSON", s == 400 and json.loads(b).get("code") == "INVALID_REQUEST", s)
    s, h, b = post("/api/query", {"prompt": "hi", "max_cost_usd": 0.01, "max_latency_ms": 5000})
    check("max_cost_usd / max_latency_ms accepted", s == 200, s)

    # OpenAI-compatible API
    s, b = get("/v1/models")
    ids = [m["id"] for m in json.loads(b)["data"]]
    check("GET /v1/models through the rewrite", s == 200 and "multillm/fast" in ids, ids)

    s, h, b = post(
        "/v1/chat/completions",
        {"model": "multillm/fast", "messages": [{"role": "system", "content": "Be terse."}, {"role": "user", "content": "REST or gRPC?"}]},
    )
    d = json.loads(b)
    check("POST /v1/chat/completions -> chat.completion", s == 200 and d.get("object") == "chat.completion", s)
    check("assistant message content present", bool(d["choices"][0]["message"]["content"]))
    check("usage is populated (estimated)", d["usage"]["total_tokens"] > 0, d.get("usage"))
    check("_multillm metadata present", "providers_used" in d.get("_multillm", {}))

    s, h, b = post("/v1/chat/completions", {"model": "multillm/fast", "stream": True, "messages": [{"role": "user", "content": "REST or gRPC?"}]})
    ev = sse_events(b)
    chunks = [e for e in ev if isinstance(e, dict) and "choices" in e]
    text = "".join(c["choices"][0]["delta"].get("content", "") for c in chunks)
    check("v1 stream: first chunk carries the assistant role", bool(chunks) and chunks[0]["choices"][0]["delta"].get("role") == "assistant")
    check("v1 stream: content assembles to an answer", len(text) > 10, text[:60])
    check(
        "v1 stream: finish_reason stop and usage on the last chunk",
        bool(chunks) and chunks[-1]["choices"][0]["finish_reason"] == "stop" and chunks[-1].get("usage", {}).get("total_tokens", 0) > 0,
    )
    check("v1 stream: terminated with [DONE]", bool(ev) and ev[-1] == "[DONE]")
    check("v1 stream: no error frame", not any(isinstance(e, dict) and "error" in e for e in ev))

    s, h, b = post("/v1/chat/completions", {"model": "multillm/fast", "providers_only": ["gemini"], "messages": [{"role": "user", "content": "hi"}]})
    check("v1 passes the 400 through", s == 400 and json.loads(b).get("code") == "INVALID_REQUEST", s)
    s, h, b = post("/v1/chat/completions", {"model": "constructor", "messages": [{"role": "user", "content": "hi"}]})
    check("v1 model 'constructor' falls back safely", s == 200 and json.loads(b)["model"] == "multillm/fast", s)
    s, h, b = post("/v1/chat/completions", {"model": "multillm/fast", "messages": []})
    check("v1 empty messages -> 400", s == 400, s)


def configured_providers(ensemble_base):
    """Names of the providers the ensemble loaded, read from its health endpoint."""
    with urllib.request.urlopen(ensemble_base + "/api/health", timeout=10) as r:
        health = json.loads(r.read().decode())
    names = []
    for line in str(health.get("provider_status", "")).splitlines():
        m = re.match(r"\s*-\s*(.+?):\s*model=", line)
        if m:
            names.append(m.group(1))
    return names


def main():
    ap = argparse.ArgumentParser(description=__doc__.split("\n\n")[0])
    ap.add_argument("--next-port", type=int, default=3123)
    ap.add_argument("--ensemble-port", type=int, default=8765)
    ap.add_argument("--stub-port", type=int, default=8791)
    args = ap.parse_args()

    for name, port in (("Next.js", args.next_port), ("ensemble", args.ensemble_port), ("stub", args.stub_port)):
        if port_in_use(port):
            print(f"Port {port} ({name}) is already in use. Stop whatever is using it, or pass a different port.")
            return 2

    npx = shutil.which("npx")
    if not npx:
        print("npx not found on PATH; install Node.js.")
        return 2

    stub_base = f"http://127.0.0.1:{args.stub_port}"
    ensemble_base = f"http://127.0.0.1:{args.ensemble_port}"
    next_base = f"http://localhost:{args.next_port}"
    procs = Procs()
    try:
        print(f"Starting the stack (logs in {procs.logdir}) ...")
        procs.start("stub", [sys.executable, str(HERE / "stub_llm.py"), str(args.stub_port)], HERE, base_env())

        ensemble_env = base_env()
        ensemble_env.update({k: "" for k in PROVIDER_KEY_VARS})
        ensemble_env.update(
            {"OPENAI_API_KEY": "sk-stub-not-a-real-key", "OPENAI_BASE_URL": f"{stub_base}/v1", "INTERNAL_API_SECRET": INTERNAL_SECRET}
        )
        procs.start(
            "ensemble",
            [sys.executable, "-m", "uvicorn", "main:app", "--port", str(args.ensemble_port)],
            ENSEMBLE_DIR,
            ensemble_env,
        )
        wait_for(ensemble_base + "/api/health", 90, procs, "ensemble")

        # Refuse to continue if anything but the stub is configured: this is the
        # guard that keeps a real provider key from ever being spent here.
        names = configured_providers(ensemble_base)
        if names != [STUB_PROVIDER_NAME]:
            print(f"ABORTING before sending any query: the ensemble loaded providers {names}, expected only [{STUB_PROVIDER_NAME!r}].")
            return 3
        print(f"Ensemble providers: {names} (stub only). Starting Next.js in demo mode ...")

        next_env = base_env()
        next_env.update(
            {
                # Empty Supabase settings switch the app into demo mode (see lib/demoMode.ts).
                "NEXT_PUBLIC_SUPABASE_URL": "",
                "NEXT_PUBLIC_SUPABASE_ANON_KEY": "",
                "PYTHON_ENSEMBLE_INTERNAL_URL": ensemble_base,
                "INTERNAL_API_SECRET": INTERNAL_SECRET,
            }
        )
        procs.start("next", [npx, "next", "dev", "-p", str(args.next_port)], APP_ROOT, next_env)
        wait_for(next_base + "/", 180, procs, "next")

        print("\nRunning checks ...\n")
        run_checks(next_base)
    except KeyboardInterrupt:
        print("\nInterrupted.")
        return 130
    except Exception as exc:  # noqa: BLE001 - report any harness failure plainly
        print(f"\nHarness error: {exc}")
        return 2
    finally:
        procs.stop_all()
        print("\nStopped all processes.")

    print(f"\n{sum(results)}/{len(results)} checks passed")
    return 0 if results and all(results) else 1


if __name__ == "__main__":
    sys.exit(main())
