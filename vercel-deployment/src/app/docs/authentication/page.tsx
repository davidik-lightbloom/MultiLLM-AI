import Link from "next/link";
import CodeTabs from "@/components/docs/CodeTabs";

export const metadata = {
  title: "Authentication",
  description: "How MultiLLM API keys work, who is billed, and what happens with a missing or invalid key.",
};

export default function AuthenticationDocs() {
  return (
    <>
      <h1>Authentication</h1>
      <p className="lead">Send your API key as a bearer token. Without one, your request runs as an anonymous visitor.</p>

      <CodeTabs samples={[{ label: "Header", code: "Authorization: Bearer mllm_pro_3f9c…" }]} />

      <h2 id="keys">API keys</h2>
      <ul>
        <li>
          Create keys in <Link href="/dashboard/api-keys">Dashboard → API Keys</Link>. On a team, only an owner or
          admin can create or revoke them.
        </li>
        <li>
          The format is <code>mllm_&lt;tier&gt;_&lt;48 hex characters&gt;</code>, where the tier is{" "}
          <code>free</code>, <code>pro</code> or <code>enterprise</code>.
        </li>
        <li>
          The full key is displayed <strong>once</strong>, at creation. MultiLLM stores only a SHA-256 hash and the
          first 16 characters (the prefix shown in the dashboard) so you can tell keys apart.
        </li>
        <li>
          A key cannot be a higher tier than your plan. The request is rejected with a <code>403</code> if you ask
          for one.
        </li>
        <li>Revoke a key from the same page. It stops working immediately.</li>
      </ul>

      <h2 id="billing">What a key is billed to</h2>
      <p>
        Every request spends one credit from the account that owns the key. For a team, that is the team owner,
        whoever on the team created the key. The key&apos;s tier sets its per-minute rate limit; see{" "}
        <Link href="/docs/errors#limits">Errors &amp; limits</Link>.
      </p>

      <h2 id="invalid">A wrong or revoked key is not a 401</h2>
      <p>
        If the bearer token is not a valid, active <code>mllm_</code> key, the request is <strong>treated as
        anonymous</strong> instead of being rejected. You get the anonymous limits (3 requests a minute), nothing is
        deducted from your credits and nothing appears in your history. If an integration suddenly hits{" "}
        <code>429</code> at low volume, check the key first.
      </p>

      <h2 id="session">Dashboard sessions and anonymous use</h2>
      <p>
        The website calls the same endpoint using your signed-in session cookie, with no key. Anonymous requests need
        nothing at all and are meant for trying the product out.
      </p>

      <h2 id="safety">Keeping keys safe</h2>
      <ul>
        <li>Call MultiLLM from your server, never from browser or mobile code, where anyone can read the key.</li>
        <li>Load the key from an environment variable; do not commit it.</li>
        <li>Use one key per application so you can revoke one without touching the others.</li>
      </ul>
    </>
  );
}
