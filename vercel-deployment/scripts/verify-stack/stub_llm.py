"""A tiny OpenAI-compatible stub LLM, used by run.py to exercise the whole
MultiLLM pipeline without real providers, API keys or cost.

It answers POST .../chat/completions, both as a normal JSON response and as a
server-sent-event stream. Answers vary per call so the ensemble sees distinct
candidates to score. Listens on localhost only.

    python stub_llm.py [port]        (default 8791)
"""
import itertools
import json
import sys
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

counter = itertools.count(1)

TEXTS = [
    "REST models resources over HTTP and is easy to cache. gRPC uses contracts and binary framing, which is fast for internal services. [S1]",
    "Choose REST at the public edge for simplicity; choose gRPC between internal services for performance and strict schemas.",
    "gRPC gives streaming and generated clients; REST gives ubiquity and tooling. The right choice depends on the clients you serve.",
    "Both work. REST is resource oriented and widely supported, while gRPC is contract first and efficient.",
]


class Handler(BaseHTTPRequestHandler):
    def log_message(self, *args):  # keep the console quiet
        pass

    def do_POST(self):
        length = int(self.headers.get("content-length", 0))
        body = json.loads(self.rfile.read(length) or b"{}")
        if not self.path.endswith("/chat/completions"):
            self.send_response(404)
            self.end_headers()
            return

        n = next(counter)
        text = TEXTS[n % len(TEXTS)]
        model = body.get("model", "stub-model")

        if body.get("stream"):
            self.send_response(200)
            self.send_header("content-type", "text/event-stream")
            self.end_headers()
            words = text.split(" ")
            for i, word in enumerate(words):
                chunk = {
                    "id": f"stub-{n}",
                    "object": "chat.completion.chunk",
                    "created": 0,
                    "model": model,
                    "choices": [
                        {"index": 0, "delta": {"content": word + (" " if i < len(words) - 1 else "")}, "finish_reason": None}
                    ],
                }
                self.wfile.write(f"data: {json.dumps(chunk)}\n\n".encode())
                self.wfile.flush()
            done = {
                "id": f"stub-{n}",
                "object": "chat.completion.chunk",
                "created": 0,
                "model": model,
                "choices": [{"index": 0, "delta": {}, "finish_reason": "stop"}],
            }
            self.wfile.write(f"data: {json.dumps(done)}\n\n".encode())
            self.wfile.write(b"data: [DONE]\n\n")
            self.wfile.flush()
            return

        payload = json.dumps(
            {
                "id": f"stub-{n}",
                "object": "chat.completion",
                "created": 0,
                "model": model,
                "choices": [{"index": 0, "message": {"role": "assistant", "content": text}, "finish_reason": "stop"}],
                "usage": {"prompt_tokens": 10, "completion_tokens": 20, "total_tokens": 30},
            }
        ).encode()
        self.send_response(200)
        self.send_header("content-type", "application/json")
        self.send_header("content-length", str(len(payload)))
        self.end_headers()
        self.wfile.write(payload)


if __name__ == "__main__":
    port = int(sys.argv[1]) if len(sys.argv) > 1 else 8791
    ThreadingHTTPServer(("127.0.0.1", port), Handler).serve_forever()
