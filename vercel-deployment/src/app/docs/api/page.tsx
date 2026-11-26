import Link from "next/link";
import CodeTabs from "@/components/docs/CodeTabs";
import { SITE_URL } from "@/lib/siteUrl";

export const metadata = {
  title: "Query API",
  description: "Reference for POST /api/query: every request field, response field and response header.",
};

const fullResponse = `{
  "answer": "…the merged, cited answer…",
  "metrics": {
    "accuracy": 0.496,
    "latency_s": 23.96,
    "carbon_saved_g": 0,
    "emissions_g": 0.0075,
    "providers_used": ["Google Gemini", "Groq (OpenAI API)"]
  },
  "_source": "python-ensemble",
  "_candidates": [
    {
      "bot_name": "Factual Analyst",
      "provider_name": "Google Gemini",
      "source_score": 0.62,
      "bias_score": 0.91,
      "clarity_score": 0.8,
      "total_score": 0.74,
      "text": "…one model's answer…"
    }
  ],
  "_sources": [{ "source_id": "S1", "path": "knowledge_sources/ensemble.md", "text": "…" }],
  "token_savings": { "tokens_before": 1800, "tokens_after": 1200, "tokens_saved": 600, "tokens_saved_pct": 33.3 },
  "refined_prompt": null,
  "request_id": "ecc2e42d-c781-4da5-9e54-343da4527a2b",
  "query_id": "0b6f4c1e-3a52-4f0e-9d0b-6f3b2c1a7e11",
  "project_id": null,
  "deep_review_confidence": null,
  "routing": { "category": "general", "confidence": 0, "mode": "fast" },
  "provider_failures": [],
  "provider_source": "pool",
  "cache": { "status": "miss" }
}`;

function Table({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

export default function ApiDocs() {
  return (
    <>
      <h1>Query API</h1>
      <p className="lead">
        <code>POST {SITE_URL}/api/query</code>
      </p>
      <p>
        Runs your prompt through the ensemble and returns one merged answer, plus the individual model answers and
        scores behind it. Send <code>stream: true</code> to receive it over server-sent events instead; see{" "}
        <Link href="/docs/streaming">Streaming</Link>.
      </p>

      <h2 id="headers">Request headers</h2>
      <Table>
        <table>
          <thead>
            <tr><th>Header</th><th>Required</th><th>Description</th></tr>
          </thead>
          <tbody>
            <tr><td><code>Content-Type</code></td><td>Yes</td><td><code>application/json</code></td></tr>
            <tr><td><code>Authorization</code></td><td>No</td><td><code>Bearer mllm_…</code>. Omit to run anonymously. See <Link href="/docs/authentication">Authentication</Link>.</td></tr>
            <tr><td><code>x-request-id</code></td><td>No</td><td>Your own correlation ID. It is echoed back on the response; a UUID is generated when absent.</td></tr>
          </tbody>
        </table>
      </Table>

      <h2 id="body">Request body</h2>
      <Table>
        <table>
          <thead>
            <tr><th>Field</th><th>Type</th><th>Description</th></tr>
          </thead>
          <tbody>
            <tr><td><code>prompt</code></td><td>string, required</td><td>Your question. A missing or blank prompt returns <code>400</code>.</td></tr>
            <tr><td><code>mode</code></td><td><code>&quot;fast&quot;</code> | <code>&quot;deep&quot;</code></td><td>Fast uses a small ensemble (4 models by default). Deep uses up to 8 and, on Pro and Enterprise, adds a Deep Review. When omitted, your saved account preference applies, then <code>fast</code>. See <Link href="/docs/guides#modes">Fast vs Deep</Link>.</td></tr>
            <tr><td><code>stream</code></td><td>boolean</td><td>Return <code>text/event-stream</code> instead of JSON. Default <code>false</code>.</td></tr>
            <tr><td><code>deep_review</code></td><td>boolean</td><td>Cross-check the final answer with one extra model call and return a confidence score. <strong>Pro and Enterprise only</strong>; on other plans it is ignored and no error is returned.</td></tr>
            <tr><td><code>bot_count</code></td><td>integer</td><td>How many models answer in parallel. Clamped to 2–8; the default is 4 (8 in Deep mode when you do not set it).</td></tr>
            <tr><td><code>top_k</code></td><td>integer</td><td>How many knowledge-source passages to retrieve for grounding. Default 6.</td></tr>
            <tr><td><code>no_log</code></td><td>boolean</td><td>Set <code>true</code> (or send the header <code>x-multillm-no-log: 1</code>) to keep this request out of your saved history and out of the answer cache. The response then has <code>query_id: null</code>. It does not change what the model providers receive or what Vercel logs. See <Link href="/legal/subprocessors">Subprocessors</Link>.</td></tr>
            <tr><td><code>cache</code></td><td>boolean</td><td>Set <code>false</code> to skip the response cache. The cache only ever applies to non-streaming requests served from the shared free pool (never when your own provider keys are involved), and is private to your account. Default: on.</td></tr>
            <tr><td><code>privacy_redaction</code></td><td>boolean</td><td>Mask emails, API keys, card numbers and similar patterns before anything is sent to a model provider. On by default. See <Link href="/docs/guides#privacy">Privacy</Link>.</td></tr>
            <tr><td><code>local_only</code></td><td>boolean</td><td>Answer with MultiLLM&apos;s own small on-server model and make no calls to outside providers. Uses at most 2 bots. See <Link href="/docs/guides#local-only">Local-only mode</Link>.</td></tr>
            <tr><td><code>project_id</code></td><td>string (UUID)</td><td>Tag the query against one of your <Link href="/docs/guides#projects">client projects</Link>. An ID that does not belong to you, or an inactive project, is ignored and <code>project_id</code> comes back <code>null</code>.</td></tr>
            <tr><td><code>providers_only</code></td><td>string[]</td><td>Allowlist of provider name fragments (e.g. <code>[&quot;openai&quot;, &quot;gemini&quot;]</code>), matched case-insensitively. Only matching configured providers are queried. If none match, the request fails with <code>400</code> rather than falling back to every provider. Ignored in local-only mode.</td></tr>
            <tr><td><code>max_cost_usd</code></td><td>number</td><td><strong>Accepted but not yet enforced.</strong> Reserved for a per-query cost ceiling; sending it today has no effect on routing.</td></tr>
            <tr><td><code>max_latency_ms</code></td><td>number</td><td><strong>Accepted but not yet enforced.</strong> Reserved for a latency target; sending it today has no effect on routing.</td></tr>
          </tbody>
        </table>
      </Table>
      <p>Unknown fields are ignored. Account and caller identity are never read from the body.</p>

      <h2 id="response">Response</h2>
      <p>Status <code>200</code> with a JSON body:</p>
      <CodeTabs samples={[{ label: "200 OK", code: fullResponse }]} />

      <Table>
        <table>
          <thead>
            <tr><th>Field</th><th>Description</th></tr>
          </thead>
          <tbody>
            <tr><td><code>answer</code></td><td>The merged answer. Claims are cited to <code>[S#]</code> sources where support was found.</td></tr>
            <tr><td><code>metrics.accuracy</code></td><td>The top-scoring candidate&apos;s total score, 0 to 1. It reflects source support, bias and clarity as scored by the ensemble, not a measure of factual correctness.</td></tr>
            <tr><td><code>metrics.latency_s</code></td><td>Server-side time to produce the answer, in seconds.</td></tr>
            <tr><td><code>metrics.emissions_g</code></td><td>Estimated grams of CO₂ for the query, from a fixed grams-per-1K-tokens factor. An estimate, not a measurement.</td></tr>
            <tr><td><code>metrics.carbon_saved_g</code></td><td>Estimated grams avoided by trimming context before sending it to the models.</td></tr>
            <tr><td><code>metrics.providers_used</code></td><td>Names of the providers whose candidates made it into the result.</td></tr>
            <tr><td><code>_candidates</code></td><td>Each model&apos;s own answer with <code>source_score</code>, <code>bias_score</code>, <code>clarity_score</code> and <code>total_score</code> (0 to 1), best first.</td></tr>
            <tr><td><code>_sources</code></td><td>The knowledge passages retrieved for this prompt (<code>source_id</code>, <code>path</code>, a 200-character <code>text</code> excerpt).</td></tr>
            <tr><td><code>token_savings</code></td><td>Context-trimming statistics (<code>tokens_before</code>, <code>tokens_after</code>, <code>tokens_saved</code>, <code>tokens_saved_pct</code>), or <code>null</code>.</td></tr>
            <tr><td><code>refined_prompt</code></td><td>The rewritten prompt that was actually sent, when the prompt refiner changed it; otherwise <code>null</code>.</td></tr>
            <tr><td><code>deep_review_confidence</code></td><td>Confidence score from Deep Review, or <code>null</code> when Deep Review did not run.</td></tr>
            <tr><td><code>routing</code></td><td><code>category</code> the prompt was classified as, the classifier&apos;s <code>confidence</code>, and the <code>mode</code> used.</td></tr>
            <tr><td><code>provider_failures</code></td><td>One entry per model that failed: <code>provider_name</code>, <code>bot_name</code> and a <code>reason</code> of <code>timeout</code>, <code>rate_limited</code> or <code>error</code>. Empty when everything succeeded. A non-empty list with a normal answer means a partial ensemble.</td></tr>
            <tr><td><code>provider_source</code></td><td>Where the answering models&apos; keys came from: <code>own_keys</code> (yours only, as on every paid plan), <code>own_keys_then_pool</code>, or <code>pool</code> (the shared, capped free pool used by anonymous, free and trial accounts).</td></tr>
            <tr><td><code>cache</code></td><td><code>status</code> is <code>hit</code> (answered from the cache: no provider called, no credit spent, <code>age_seconds</code> says how old), <code>miss</code>, or <code>bypass</code> (not eligible, or you sent <code>cache: false</code>). Also in the <code>x-multillm-cache</code> header.</td></tr>
            <tr><td><code>request_id</code></td><td>Unique ID for this request. Quote it when you contact support.</td></tr>
            <tr><td><code>query_id</code></td><td>The id this query was saved under, or <code>null</code> when it was not saved (anonymous request, or the save failed). Pass it to <Link href="/docs/history">GET /api/queries/&#123;id&#125;</Link> to read back every model&apos;s answer.</td></tr>
            <tr><td><code>project_id</code></td><td>The verified project the query was tagged to, or <code>null</code>.</td></tr>
          </tbody>
        </table>
      </Table>

      <h2 id="response-headers">Response headers</h2>
      <Table>
        <table>
          <thead>
            <tr><th>Header</th><th>Description</th></tr>
          </thead>
          <tbody>
            <tr><td><code>x-request-id</code></td><td>Same value as <code>request_id</code> in the body.</td></tr>
            <tr><td><code>x-multillm-query-id</code></td><td>Same value as <code>query_id</code>, present only when the query is saved. On streaming responses this header is the only place it appears. See <Link href="/docs/history">History &amp; traces</Link>.</td></tr>
            <tr><td><code>x-multillm-decision</code></td><td>How the request was routed, e.g. <code>mode=fast; bots=4; category=general; confidence=0.00; providers=Google Gemini+Groq (OpenAI API)</code>. On streaming responses it carries only <code>mode</code> and <code>bots</code>; the full routing arrives in the final <code>done</code> event.</td></tr>
          </tbody>
        </table>
      </Table>

      <h2 id="health">Health check</h2>
      <p>
        <code>GET {SITE_URL}/api/query</code> returns the backend status and the list of configured providers. It needs
        no authentication and spends no credits.
      </p>

      <h2 id="saved">What is saved</h2>
      <p>
        For signed-in or API-key requests, the prompt, answer, candidates and metrics are stored in your account&apos;s
        query history, which powers the Analytics page. Anonymous requests are not stored against any account.
      </p>
    </>
  );
}
