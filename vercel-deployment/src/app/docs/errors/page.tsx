import Link from "next/link";
import CodeTabs from "@/components/docs/CodeTabs";
import { PLAN_CREDIT_ALLOWANCES } from "@/lib/credits";
import { RATE_LIMITS } from "@/lib/rateLimiter";
import { SITE_URL } from "@/lib/siteUrl";

export const metadata = {
  title: "Errors & limits",
  description: "MultiLLM API status codes, error bodies, per-plan rate limits and how credits are spent.",
};

function Table({ children }: { children: React.ReactNode }) {
  return <div className="overflow-x-auto">{children}</div>;
}

const retry = `import time
import requests

def ask(prompt, key, attempts=3):
    for attempt in range(attempts):
        resp = requests.post(
            "${SITE_URL}/api/query",
            headers={"Authorization": f"Bearer {key}"},
            json={"prompt": prompt},
            timeout=90,
        )
        if resp.status_code not in (429, 503):
            resp.raise_for_status()  # 400/402/403 will not succeed on retry
            return resp.json()
        # Retry-After is in seconds; fall back to exponential backoff.
        wait = int(resp.headers.get("Retry-After", 2 ** attempt))
        time.sleep(wait)
    resp.raise_for_status()`;

export default function ErrorsDocs() {
  return (
    <>
      <h1>Errors &amp; limits</h1>
      <p className="lead">
        Errors are JSON with an <code>error</code> message you can show to a person, and sometimes a machine-readable{" "}
        <code>code</code>.
      </p>
      <CodeTabs
        samples={[
          {
            label: "503 Service Unavailable",
            code: `{
  "error": "The ensemble backend is temporarily unavailable. Please try again shortly.",
  "code": "ENSEMBLE_UNAVAILABLE",
  "request_id": "ecc2e42d-c781-4da5-9e54-343da4527a2b"
}`,
          },
        ]}
      />

      <h2 id="status">Status codes</h2>
      <Table>
        <table>
          <thead>
            <tr><th>Status</th><th>Cause</th><th>Retry?</th></tr>
          </thead>
          <tbody>
            <tr><td><code>400</code></td><td>Missing or blank <code>prompt</code>, or a request the ensemble rejects (<code>code: &quot;INVALID_REQUEST&quot;</code>), for example a <code>providers_only</code> list that matches no configured provider. The <code>error</code> field says which.</td><td>No. Fix the request.</td></tr>
            <tr><td><code>402</code></td><td>Out of credits (&quot;Out of credits. Upgrade your plan to continue.&quot;), or your plan has expired (&quot;Your plan has expired. Contact us to renew.&quot;).</td><td>No, until credits reset or the plan is renewed.</td></tr>
            <tr>
              <td><code>400</code></td>
              <td>
                <code>PROVIDER_KEY_REQUIRED</code>: a paid plan runs on your own provider keys, and none are
                connected. Add one under Dashboard, API keys. Nothing is charged and no provider is called.
              </td>
              <td>No. Add a key, then retry.</td>
            </tr>
            <tr><td><code>403</code></td><td>The account has been deactivated.</td><td>No. Contact support.</td></tr>
            <tr>
              <td><code>429</code></td>
              <td>
                Too many requests in the current minute. When the shared anonymous daily cap is what stopped you, the
                body also has <code>code: &quot;anon_daily_cap&quot;</code>. Free, trial and anonymous traffic also
                has a daily share of the free pool: <code>code: &quot;pool_account_daily_cap&quot;</code> when you have
                used yours (an account with its own provider keys simply carries on from them instead).
              </td>
              <td>Yes, after <code>Retry-After</code> seconds. The anonymous daily cap lasts a 24-hour window; sign in or use a key instead.</td>
            </tr>
            <tr>
              <td><code>503</code></td>
              <td>
                <code>ENSEMBLE_UNAVAILABLE</code>: the backend did not answer in time or is down. Or{" "}
                <code>SPEND_CAP_REACHED</code>: MultiLLM has reached its overall daily provider budget and pauses
                paid-provider calls. Or <code>pool_global_daily_cap</code>: the shared free pool is used up for
                the day (add your own provider key to keep going). Or <code>BACKEND_NOT_CONFIGURED</code>: a
                deployment problem on our side, never a problem with your request.
              </td>
              <td>Yes, after <code>Retry-After</code> (30 s and 300 s respectively).</td>
            </tr>
          </tbody>
        </table>
      </Table>
      <p>
        Every error response carries an <code>x-request-id</code> header. Include it when you write to support so the
        exact request can be found.
      </p>

      <h2 id="limits">Rate limits</h2>
      <p>
        Limits are counted per one-minute window. A signed-in account is limited as a whole; an API key is limited on
        its own, at the rate of its tier. On top of that, all traffic from one IP address is capped at {RATE_LIMITS.enterprise.toLocaleString("en-US")}{" "}
        requests per minute, which only matters if many accounts share an address.
      </p>
      <Table>
        <table>
          <thead>
            <tr><th>Caller</th><th>Requests per minute</th></tr>
          </thead>
          <tbody>
            <tr><td>Anonymous (per IP address)</td><td>3</td></tr>
            <tr><td>Free</td><td>{RATE_LIMITS.free}</td></tr>
            <tr><td>Pro</td><td>{RATE_LIMITS.pro}</td></tr>
            <tr><td>Enterprise</td><td>{RATE_LIMITS.enterprise}</td></tr>
          </tbody>
        </table>
      </Table>

      <h2 id="credits">Credits</h2>
      <p>Each request, streaming or not, costs one credit. Allowances reset every 30 days.</p>
      <Table>
        <table>
          <thead>
            <tr><th>Plan</th><th>Credits per period</th></tr>
          </thead>
          <tbody>
            <tr><td>Free</td><td>{PLAN_CREDIT_ALLOWANCES.free.toLocaleString("en-US")}</td></tr>
            <tr><td>Pro</td><td>{PLAN_CREDIT_ALLOWANCES.pro.toLocaleString("en-US")}</td></tr>
            <tr><td>Enterprise</td><td>{PLAN_CREDIT_ALLOWANCES.enterprise.toLocaleString("en-US")} (higher on request)</td></tr>
          </tbody>
        </table>
      </Table>
      <ul>
        <li>
          The credit is taken <strong>when the request is accepted</strong>, before any model runs. A request that
          fails afterwards (for example a <code>503</code>) still costs one credit. This is deliberate: it stops
          concurrent requests from overspending a balance.
        </li>
        <li>Rejected requests (<code>400</code>, <code>429</code>) do not spend credits.</li>
        <li>
          Local-only requests still count as a credit. See <Link href="/docs/guides#local-only">Local-only mode</Link>.
        </li>
        <li>Anonymous requests are not tied to an account and spend no credits; they are limited by the rates above.</li>
      </ul>

      <h2 id="partial">Partial failures are not errors</h2>
      <p>
        If some models fail but at least one answers, you still receive <code>200</code> and a usable answer. Read{" "}
        <code>provider_failures</code> in the response to see which ones failed and why. If every remote provider
        fails you get a <code>503</code> (or a streamed <code>error</code> event).
      </p>

      <h2 id="retrying">Retrying safely</h2>
      <p>
        Retry only <code>429</code> and <code>503</code>, honour <code>Retry-After</code>, and cap the number of
        attempts. Remember that a retried request after a <code>503</code> spends another credit.
      </p>
      <CodeTabs samples={[{ label: "Python", code: retry }]} />
    </>
  );
}
