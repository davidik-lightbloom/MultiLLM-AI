import Link from "next/link";
import CodeTabs from "@/components/docs/CodeTabs";
import { SITE_URL } from "@/lib/siteUrl";

export const metadata = {
  title: "Streaming",
  description: "Stream a MultiLLM answer over server-sent events: event types, the final payload and client examples.",
};

const transcript = `data: {"event": "status", "stage": "querying_models"}

data: {"event": "status", "stage": "scoring_candidates"}

data: {"event": "status", "stage": "synthesizing"}

data: {"event": "token", "text": "Microservices "}

data: {"event": "token", "text": "trade operational simplicity "}

data: {"event": "done", "answer": "Microservices trade operational simplicity …",
       "candidates": [ … ], "sources": [ … ],
       "metrics": { "source_support": 0.61, "bias": 0.9, "clarity": 0.8, "top_score": 0.74,
                    "latency_ms": 23960.2, "carbon_saved_g": 0, "emissions_g": 0.0075 },
       "providers_used": ["Google Gemini", "Groq (OpenAI API)"],
       "routing": { "category": "general", "confidence": 0, "mode": "fast" },
       "confidence_score": null, "provider_failures": [], "request_id": "ecc2e42d-…" }`;

const js = `const res = await fetch("${SITE_URL}/api/query", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.MULTILLM_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ prompt: "Compare REST and gRPC", stream: true }),
});
if (!res.ok) throw new Error(\`MultiLLM returned \${res.status}\`); // errors before the stream are plain JSON

const reader = res.body.getReader();
const decoder = new TextDecoder();
let buffer = "";
let text = "";
let final = null;

while (true) {
  const { done, value } = await reader.read();
  if (done) break;
  buffer += decoder.decode(value, { stream: true });

  let end;
  while ((end = buffer.indexOf("\\n\\n")) !== -1) {
    const raw = buffer.slice(0, end);
    buffer = buffer.slice(end + 2);
    const line = raw.split("\\n").find((l) => l.startsWith("data:"));
    if (!line) continue;
    const event = JSON.parse(line.slice(5).trim());

    if (event.event === "token") text += event.text;
    else if (event.event === "redacted") text = event.text; // replaces everything so far
    else if (event.event === "done") final = event;
    else if (event.event === "error") throw new Error(event.detail ?? event.code);
  }
}
console.log(final?.answer ?? text);`;

const python = `import json
import os
import requests

with requests.post(
    "${SITE_URL}/api/query",
    headers={"Authorization": f"Bearer {os.environ['MULTILLM_API_KEY']}"},
    json={"prompt": "Compare REST and gRPC", "stream": True},
    stream=True,
    timeout=120,
) as resp:
    resp.raise_for_status()  # errors before the stream are plain JSON
    text, final = "", None
    for line in resp.iter_lines(decode_unicode=True):
        if not line or not line.startswith("data:"):
            continue
        event = json.loads(line[5:].strip())
        if event["event"] == "token":
            text += event["text"]
        elif event["event"] == "redacted":
            text = event["text"]  # replaces everything so far
        elif event["event"] == "done":
            final = event
        elif event["event"] == "error":
            raise RuntimeError(event.get("detail") or event.get("code"))

print(final["answer"] if final else text)`;

function Table({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

export default function StreamingDocs() {
  return (
    <>
      <h1>Streaming</h1>
      <p className="lead">
        Add <code>&quot;stream&quot;: true</code> to the request body and the answer arrives as server-sent events
        while it is being written, instead of after the whole pipeline finishes.
      </p>

      <p>
        The request, authentication, credits and limits are identical to the{" "}
        <Link href="/docs/api">non-streaming call</Link>. The response has <code>Content-Type: text/event-stream</code>.
        Each event is one <code>data: {"{…}"}</code> line followed by a blank line.
      </p>

      <h2 id="events">Event types</h2>
      <Table>
        <table>
          <thead>
            <tr><th><code>event</code></th><th>Fields</th><th>Meaning</th></tr>
          </thead>
          <tbody>
            <tr><td><code>status</code></td><td><code>stage</code></td><td>Progress through the pipeline: <code>querying_models</code>, <code>scoring_candidates</code>, <code>synthesizing</code>, and <code>deep_review</code> when a Deep Review runs.</td></tr>
            <tr><td><code>token</code></td><td><code>text</code></td><td>The next piece of the final answer. Append it.</td></tr>
            <tr><td><code>redacted</code></td><td><code>text</code></td><td>The answer contained something sensitive that had to be masked. <strong>Replace</strong> everything you have shown so far with this text.</td></tr>
            <tr><td><code>done</code></td><td>full result</td><td>Always the last event of a successful stream; see below.</td></tr>
            <tr><td><code>error</code></td><td><code>detail</code>, <code>code</code>?, <code>request_id</code></td><td>The stream failed after it started. <code>code</code> is <code>no_remote_provider_answered</code> when every provider failed.</td></tr>
          </tbody>
        </table>
      </Table>

      <CodeTabs samples={[{ label: "Example stream", code: transcript }]} />

      <h2 id="done">The final <code>done</code> event</h2>
      <p>
        It carries the same information as the non-streaming JSON response, with three differences to watch for when
        you share parsing code between the two:
      </p>
      <ul>
        <li>
          <code>metrics</code> has a different shape: <code>source_support</code>, <code>bias</code>,{" "}
          <code>clarity</code>, <code>top_score</code>, <code>latency_ms</code> (milliseconds, not seconds),{" "}
          <code>carbon_saved_g</code> and <code>emissions_g</code>.
        </li>
        <li>
          The Deep Review score is called <code>confidence_score</code>, not <code>deep_review_confidence</code>.
        </li>
        <li>
          Fields are unprefixed here (<code>candidates</code>, <code>sources</code>), and <code>provider_status</code>{" "}
          is included.
        </li>
      </ul>

      <h2 id="examples">Reading the stream</h2>
      <CodeTabs samples={[{ label: "JavaScript", code: js }, { label: "Python", code: python }]} />

      <h2 id="failures">How failures look</h2>
      <ul>
        <li>
          <strong>Before the stream starts</strong> (rate limit, no credits, backend down), you get an ordinary JSON
          error with the matching HTTP status; see <Link href="/docs/errors">Errors &amp; limits</Link>.
        </li>
        <li>
          <strong>After it starts</strong>, the HTTP status is already <code>200</code>, so a failure is delivered as
          an <code>error</code> event. Always check for it, and treat a stream that ends without <code>done</code> as
          failed.
        </li>
        <li>
          A credit is spent when the request is accepted, not when the stream finishes, so a stream that fails midway
          still costs one credit.
        </li>
      </ul>

      <h2 id="saved">History</h2>
      <p>
        The query is written to your history once the final <code>done</code> event has been sent. A dropped
        connection before that point leaves no history entry.
      </p>
    </>
  );
}
