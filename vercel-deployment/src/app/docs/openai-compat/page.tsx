import Link from "next/link";
import CodeTabs from "@/components/docs/CodeTabs";
import { SITE_URL } from "@/lib/siteUrl";

export const metadata = {
  title: "OpenAI compatibility",
  description: "Point any OpenAI SDK or tool at MultiLLM: baseURL, model aliases, streaming and limitations.",
};

const pythonSdk = `from openai import OpenAI

client = OpenAI(
    base_url="${SITE_URL}/v1",
    api_key="mllm_pro_...",  # Your MultiLLM platform key
)

resp = client.chat.completions.create(
    model="multillm/fast",
    messages=[
        {"role": "system", "content": "You are a concise engineering lead."},
        {"role": "user", "content": "What are the tradeoffs of SQLite for local dev?"},
    ],
)

print(resp.choices[0].message.content)`;

const nodeSdk = `import OpenAI from "openai";

const client = new OpenAI({
  baseURL: "${SITE_URL}/v1",
  apiKey: process.env.MULTILLM_API_KEY,
});

const completion = await client.chat.completions.create({
  model: "multillm/fast",
  messages: [{ role: "user", content: "Explain CRDTs in one sentence." }],
  stream: true,
});

for await (const chunk of completion) {
  process.stdout.write(chunk.choices[0]?.delta?.content || "");
}`;

const curl = `curl ${SITE_URL}/v1/chat/completions \\
  -H "Authorization: Bearer $MULTILLM_API_KEY" \\
  -H "Content-Type: application/json" \\
  -d '{
    "model": "multillm/fast",
    "messages": [{"role": "user", "content": "Compare REST and gRPC"}]
  }'`;

export default function OpenAiCompatDocs() {
  return (
    <>
      <h1>OpenAI compatibility</h1>
      <p className="lead">
        MultiLLM exposes an OpenAI-compatible <code>/v1/chat/completions</code> endpoint so you can point existing
        tools, SDKs and agent frameworks at it by changing only the <code>baseURL</code> and your API key.
      </p>

      <h2 id="base-url">Base URL and auth</h2>
      <p>
        Base URL: <code>{SITE_URL}/v1</code>
        <br />
        API key: Any platform key starting with <code>mllm_</code>, created in{" "}
        <Link href="/dashboard/api-keys">Dashboard → API Keys</Link>. See{" "}
        <Link href="/docs/authentication">Authentication</Link>.
      </p>

      <h2 id="models">Supported models (aliases)</h2>
      <p>
        Instead of naming a single model (like <code>gpt-4o</code>), name an ensemble strategy. MultiLLM treats the{" "}
        <code>model</code> parameter as an alias:
      </p>
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr><th>Model string</th><th>Strategy</th><th>Description</th></tr>
          </thead>
          <tbody>
            <tr><td><code>multillm/fast</code></td><td>Fast mode</td><td>Small ensemble (default 4 models). Fastest answer. Default when omitted or unrecognized.</td></tr>
            <tr><td><code>multillm/deep</code></td><td>Deep mode</td><td>Larger ensemble (up to 8 models) plus Deep Review on Pro/Enterprise plans.</td></tr>
            <tr><td><code>multillm/code</code></td><td>Deep mode</td><td>Currently identical to <code>multillm/deep</code>. The name is reserved so a code-specific strategy can be added later without changing what you send.</td></tr>
          </tbody>
        </table>
      </div>
      <p>
        <code>GET {SITE_URL}/v1/models</code> returns this list so client libraries that query for available models
        succeed without configuration.
      </p>

      <h2 id="examples">SDK examples</h2>
      <CodeTabs
        samples={[
          { label: "Python (openai)", code: pythonSdk },
          { label: "Node.js (openai)", code: nodeSdk },
          { label: "curl", code: curl },
        ]}
      />

      <h2 id="differences">What is supported vs ignored</h2>
      <div className="overflow-x-auto">
        <table>
          <thead>
            <tr><th>OpenAI feature</th><th>Status</th><th>Notes</th></tr>
          </thead>
          <tbody>
            <tr><td><code>messages</code></td><td>Supported</td><td>System, user and assistant messages are flattened with role prefixes into the ensemble prompt.</td></tr>
            <tr><td><code>stream: true</code></td><td>Supported</td><td>Server-sent events emitting <code>chat.completion.chunk</code> deltas, terminating with <code>data: [DONE]</code>.</td></tr>
            <tr><td><code>usage</code></td><td>Supported</td><td>Estimated prompt and completion token counts (~4 chars/token heuristic).</td></tr>
            <tr><td><code>response_format</code> (JSON mode)</td><td>Not supported</td><td>The ensemble does not force JSON output today. Use the prompt to request JSON.</td></tr>
            <tr><td><code>tools</code> / function calling</td><td>Not supported</td><td>MultiLLM is an ensemble of free-text models; tool orchestration is not passed through to individual models.</td></tr>
            <tr><td><code>temperature</code>, <code>top_p</code>, <code>max_tokens</code></td><td>Ignored</td><td>The ensemble synthesizes across multiple providers with different sampling mechanics; individual sampling parameters are ignored.</td></tr>
          </tbody>
        </table>
      </div>

      <h2 id="errors">Errors</h2>
      <p>
        Failures use OpenAI&apos;s own error shape, so the official SDKs raise their normal typed exceptions with a
        readable message (for example <code>BadRequestError</code> for a 400 and{" "}
        <code>RateLimitError</code> for a 429):
      </p>
      <pre>
        <code>{`{
  "error": {
    "message": "Your plan runs on your own provider keys. Add at least one in Dashboard, API keys, then try again.",
    "type": "invalid_request_error",
    "param": null,
    "code": "PROVIDER_KEY_REQUIRED",
    "request_id": "…"
  }
}`}</code>
      </pre>
      <p>
        The HTTP status is unchanged, and <code>Retry-After</code> is kept on a 429 or 503. Every error carries an{" "}
        <code>x-request-id</code> (yours if you sent one); quote it when you write to support. The codes are listed on{" "}
        <Link href="/docs/errors">Errors</Link>.
      </p>

      <h2 id="cors">Calling it from a browser</h2>
      <p>
        The <code>/v1</code> endpoints answer CORS preflight requests and allow any origin, so a browser sandbox can call
        them. Authentication is a Bearer key in a header, never a cookie. That also means a key placed in
        front-end code is public: call MultiLLM from your server and keep the key there.
      </p>

      <h2 id="multillm-metadata">MultiLLM metadata</h2>
      <p>
        Responses carry MultiLLM-specific observability fields in two places:
      </p>
      <ul>
        <li>
          <strong><code>x-multillm-decision</code> header:</strong> echoed verbatim from the routing engine, e.g.{" "}
          <code>mode=fast; bots=4; providers=Google Gemini+Groq</code>. Survives into HTTP access logs.
        </li>
        <li>
          <strong><code>_multillm</code> response field:</strong> a namespaced object containing{" "}
          <code>routing</code>, <code>providers_used</code>, <code>provider_failures</code>,{" "}
          <code>top_score</code>, <code>request_id</code>, <code>provider_source</code> (<code>own_keys</code>,{" "}
          <code>own_keys_then_pool</code> or <code>pool</code>) and <code>cache</code> (<code>status</code> is{" "}
          <code>hit</code>, <code>miss</code> or <code>bypass</code>). The cache applies only to non-streaming pool
          requests; a hit costs no credit. Send <code>cache: false</code> in the body to skip it.
        </li>
      </ul>
      <p>
        Typed OpenAI SDKs may not expose fields they do not know about. If you need <code>_multillm</code>, read the
        raw JSON body (for example with <code>curl</code>, or your SDK&apos;s raw-response option). The{" "}
        <code>x-multillm-decision</code> header is available on every response.
      </p>
    </>
  );
}
