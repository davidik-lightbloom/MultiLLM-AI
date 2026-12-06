import Link from "next/link";
import CodeTabs from "@/components/docs/CodeTabs";
import { RATE_LIMITS } from "@/lib/rateLimiter";
import { SITE_URL } from "@/lib/siteUrl";

export const metadata = {
  title: "History & traces",
  description: "Look up any saved query by id and list your query history over the API.",
};

function Table({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

const getOne = `curl ${SITE_URL}/api/queries/$QUERY_ID \\
  -H "Authorization: Bearer $MULTILLM_API_KEY"`;

const getOnePython = `import os
import requests

resp = requests.get(
    f"${SITE_URL}/api/queries/{query_id}",
    headers={"Authorization": f"Bearer {os.environ['MULTILLM_API_KEY']}"},
    timeout=30,
)
resp.raise_for_status()
trace = resp.json()
for c in trace["candidates"]:
    print(c["provider_name"], c["total_score"])`;

const oneResponse = `{
  "id": "0b6f4c1e-3a52-4f0e-9d0b-6f3b2c1a7e11",
  "prompt": "Compare REST and gRPC",
  "answer": "REST is resource oriented; gRPC is contract first. [S1]",
  "created_at": "2026-11-21T10:00:00.000Z",
  "project_id": null,
  "top_provider": "Google Gemini",
  "metrics": {
    "accuracy": 0.81,
    "latency_s": 23.96,
    "carbon_saved_g": 0,
    "emissions_g": 0.0075,
    "estimated_cost_usd": 0.0004
  },
  "candidates": [
    {
      "bot_name": "Factual Analyst",
      "provider_name": "Google Gemini",
      "source_score": 0.62,
      "bias_score": 0.91,
      "clarity_score": 0.8,
      "total_score": 0.81,
      "text": "…one model's answer…"
    }
  ],
  "sources": [{ "source_id": "S1", "path": "knowledge_sources/ensemble.md", "text": "…" }]
}`;

const list = `curl "${SITE_URL}/api/queries?limit=20&q=grpc" \\
  -H "Authorization: Bearer $MULTILLM_API_KEY"`;

const listResponse = `{
  "queries": [
    {
      "id": "0b6f4c1e-3a52-4f0e-9d0b-6f3b2c1a7e11",
      "prompt": "Compare REST and gRPC",
      "top_provider": "Google Gemini",
      "confidence_score": 0.81,
      "latency_ms": 23960,
      "estimated_cost_usd": 0.0004,
      "created_at": "2026-11-21T10:00:00.000Z"
    }
  ],
  "has_more": false
}`;

export default function HistoryDocs() {
  return (
    <>
      <h1>History &amp; traces</h1>
      <p className="lead">
        Every query you run while signed in, or with an API key, is saved. You can list them, and open any one to see
        each model&apos;s own answer and score, which is what you need to work out why a request answered the way it
        did.
      </p>

      <h2 id="id">Finding the id</h2>
      <p>
        A saved query&apos;s id comes back as <code>query_id</code> in the JSON response of{" "}
        <Link href="/docs/api">POST /api/query</Link>, and in an <code>x-multillm-query-id</code> response header. The
        header is the only place it appears when you use <Link href="/docs/streaming">streaming</Link>, because the
        id has to be sent before the answer exists.
      </p>
      <p>
        <code>query_id</code> is <code>null</code> (and the header is absent) when the query was not saved:
        anonymous requests are never saved, and neither is a request whose save failed. It is not the same value as{" "}
        <code>request_id</code>, which identifies the HTTP request for support.
      </p>

      <h2 id="get-one">Get one query</h2>
      <p>
        <code>GET {SITE_URL}/api/queries/&#123;id&#125;</code>
      </p>
      <CodeTabs samples={[{ label: "curl", code: getOne }, { label: "Python", code: getOnePython }]} />
      <CodeTabs samples={[{ label: "200 OK", code: oneResponse }]} />
      <p>
        <code>candidates</code> holds every model&apos;s answer with its <code>source_score</code>,{" "}
        <code>bias_score</code>, <code>clarity_score</code> and <code>total_score</code> (0 to 1, best first), exactly
        as in <code>_candidates</code> on the original response. <code>sources</code> is the retrieved knowledge
        passages.
      </p>

      <h3 id="not-stored">What is not stored</h3>
      <p>
        Only what is listed above is saved. <code>provider_failures</code>, the <code>routing</code> decision, the
        rewritten prompt and the token-savings figures exist only in the live response, so they cannot be fetched
        later. If you need them, record them when you make the request.
      </p>

      <h2 id="list">List your queries</h2>
      <p>
        <code>GET {SITE_URL}/api/queries</code>
      </p>
      <Table>
        <table>
          <thead>
            <tr><th>Parameter</th><th>Default</th><th>Description</th></tr>
          </thead>
          <tbody>
            <tr><td><code>limit</code></td><td>20</td><td>Page size, 1 to 50. Larger values are capped at 50; invalid values use the default.</td></tr>
            <tr><td><code>offset</code></td><td>0</td><td>Rows to skip. Use it with <code>has_more</code> to page.</td></tr>
            <tr><td><code>q</code></td><td>none</td><td>Only queries whose prompt contains this text, case-insensitive. Up to 100 characters. <code>%</code> and <code>_</code> match literally.</td></tr>
          </tbody>
        </table>
      </Table>
      <CodeTabs samples={[{ label: "curl", code: list }]} />
      <CodeTabs samples={[{ label: "200 OK", code: listResponse }]} />
      <p>
        Results are newest first. The list returns summaries only, with no answer, candidates or sources, to keep
        pages small; fetch a single query for those. <code>has_more</code> tells you whether another page exists.
      </p>

      <h2 id="access">Who can read what</h2>
      <ul>
        <li>
          Authenticate with an API key (<code>Authorization: Bearer mllm_…</code>) or from a signed-in dashboard
          session. See <Link href="/docs/authentication">Authentication</Link>.
        </li>
        <li>
          You see the history of your account, or your team owner&apos;s account if you are on a team. An id that
          belongs to someone else returns <code>404</code>, the same as one that does not exist, so ids cannot be
          probed.
        </li>
        <li>Reading history makes no provider calls.</li>
        <li>
          API keys are rate limited per key on the same per-minute tiers as queries (free {RATE_LIMITS.free}, pro{" "}
          {RATE_LIMITS.pro}, enterprise {RATE_LIMITS.enterprise}). Exceeding it returns <code>429</code> with a{" "}
          <code>Retry-After</code> header.
        </li>
        <li>
          Saved queries are kept until you delete your account, which removes them. The{" "}
          <Link href="/dashboard/history">History page</Link> in the dashboard shows the same data.
        </li>
      </ul>

      <h2 id="errors">Errors</h2>
      <Table>
        <table>
          <thead>
            <tr><th>Status</th><th>Cause</th></tr>
          </thead>
          <tbody>
            <tr><td><code>401</code></td><td>No valid API key and no signed-in session.</td></tr>
            <tr><td><code>404</code></td><td>The id is malformed, does not exist, or belongs to another account.</td></tr>
            <tr><td><code>429</code></td><td>An API key exceeded its per-minute limit. Retry after <code>Retry-After</code> seconds.</td></tr>
          </tbody>
        </table>
      </Table>
    </>
  );
}
