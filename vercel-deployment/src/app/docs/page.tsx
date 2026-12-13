import Link from "next/link";
import CodeTabs from "@/components/docs/CodeTabs";
import { SITE_URL } from "@/lib/siteUrl";
import { DOCS_NAV } from "@/lib/docsNav";

export const metadata = {
  title: "Quickstart",
  description: "Make your first MultiLLM request with curl, Python or JavaScript.",
};

const curl = `curl ${SITE_URL}/api/query \\
  -H "Authorization: Bearer $MULTILLM_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{"prompt": "What are the tradeoffs of microservices?"}'`;

const python = `import os
import requests

resp = requests.post(
    "${SITE_URL}/api/query",
    headers={"Authorization": f"Bearer {os.environ['MULTILLM_API_KEY']}"},
    json={"prompt": "What are the tradeoffs of microservices?"},
    timeout=90,  # an ensemble answer takes 10-30 s; see "Latency" below
)
resp.raise_for_status()
data = resp.json()
print(data["answer"])
print(data["metrics"]["providers_used"])`;

const js = `const res = await fetch("${SITE_URL}/api/query", {
  method: "POST",
  headers: {
    Authorization: \`Bearer \${process.env.MULTILLM_API_KEY}\`,
    "Content-Type": "application/json",
  },
  body: JSON.stringify({ prompt: "What are the tradeoffs of microservices?" }),
  signal: AbortSignal.timeout(90_000),
});
if (!res.ok) throw new Error(\`MultiLLM returned \${res.status}\`);
const data = await res.json();
console.log(data.answer);`;

const response = `{
  "answer": "Microservices trade operational simplicity for independent deployment ...",
  "metrics": {
    "accuracy": 0.496,
    "latency_s": 23.96,
    "carbon_saved_g": 0,
    "emissions_g": 0.0075,
    "providers_used": ["Google Gemini", "Groq (OpenAI API)"]
  },
  "request_id": "ecc2e42d-c781-4da5-9e54-343da4527a2b",
  "routing": { "category": "general", "confidence": 0, "mode": "fast" }
}`;

export default function DocsHome() {
  return (
    <>
      <h1>MultiLLM API</h1>
      <p className="lead">
        One request, several models. MultiLLM sends your prompt to multiple LLMs in parallel, scores every answer for
        source support, bias and clarity, and merges the best parts into a single cited answer.
      </p>

      <h2 id="try">1. What an anonymous request gets</h2>
      <p>
        The endpoint accepts anonymous requests, limited to 3 per minute per IP and a shared daily cap across all
        anonymous traffic. MultiLLM runs on your own provider keys, so with no account an anonymous request is
        answered with <code>402</code> <code>NO_PROVIDER_KEYS</code> and nothing is called:
      </p>
      <CodeTabs
        samples={[
          {
            label: "curl",
            code: `curl ${SITE_URL}/api/query \\\n  -H "Content-Type: application/json" \\\n  -d '{"prompt": "Say hello"}'`,
          },
        ]}
      />

      <h2 id="key">2. Get an API key</h2>
      <ol>
        <li>
          <Link href="/login">Sign in</Link> and open <Link href="/dashboard/api-keys">Dashboard → API Keys</Link>.
        </li>
        <li>Choose <strong>Generate API Key</strong>, name it, and copy the key.</li>
      </ol>
      <p>
        The key starts with <code>mllm_</code> and is shown <strong>once</strong>; only a hash is stored. Keep it on
        your server. See <Link href="/docs/authentication">Authentication</Link>.
      </p>

      <h2 id="request">3. Make a request</h2>
      <CodeTabs samples={[{ label: "curl", code: curl }, { label: "Python", code: python }, { label: "JavaScript", code: js }]} />
      <p>A successful response is JSON (trimmed here; every field is described in the <Link href="/docs/api">Query API</Link> reference):</p>
      <CodeTabs samples={[{ label: "200 OK", code: response }]} />

      <h2 id="latency">Latency</h2>
      <p>
        Several models answer, then a synthesis step merges them, so a request takes roughly 10 to 30 seconds. Set your
        client timeout to at least 60 seconds. Non-streaming requests are cut off after 55 seconds of waiting on the
        backend and return a <code>503</code>. If a person is waiting on the answer, use{" "}
        <Link href="/docs/streaming">streaming</Link> so text appears as it is written.
      </p>

      <h2 id="next">Where to go next</h2>
      <ul>
        {DOCS_NAV.filter((item) => item.href !== "/docs").map((item) => (
          <li key={item.href}>
            <Link href={item.href}>{item.title}</Link> — {item.summary}
          </li>
        ))}
      </ul>
    </>
  );
}
