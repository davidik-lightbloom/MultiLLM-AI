import Link from "next/link";
import { CLIENT_PROJECT_LIMITS, TEAM_SEAT_LIMITS } from "@/lib/planLimits";

export const metadata = {
  title: "Guides",
  description: "Fast vs Deep mode, privacy redaction, local-only mode, client projects, teams and common questions.",
};

function limit(n: number): string {
  return Number.isFinite(n) ? String(n) : "unlimited";
}

export default function GuidesDocs() {
  return (
    <>
      <h1>Guides</h1>

      <h2 id="modes">Fast vs Deep</h2>
      <p>
        <strong>Fast</strong> is the default: a small ensemble (4 models unless you set <code>bot_count</code>) for
        quick, cost-conscious answers. <strong>Deep</strong> raises the ensemble to as many as 8 models and, on Pro
        and Enterprise, also runs a Deep Review that cross-checks the final answer and returns a confidence score in{" "}
        <code>deep_review_confidence</code>. Deep takes longer and uses the same single credit.
      </p>
      <ul>
        <li>
          Set it per request with <code>&quot;mode&quot;: &quot;deep&quot;</code>, or save a default in{" "}
          <Link href="/dashboard/settings">Dashboard → Settings</Link>. A value in the request always wins.
        </li>
        <li>
          If you pass your own <code>bot_count</code>, Deep keeps it rather than raising it to 8.
        </li>
        <li>
          On Free, Deep still uses more models but never runs the Deep Review, and <code>deep_review_confidence</code>{" "}
          stays <code>null</code>.
        </li>
      </ul>

      <h2 id="privacy">Privacy redaction</h2>
      <p>
        Before your prompt leaves for any model provider, MultiLLM masks patterns that look sensitive: OpenAI-style
        API keys, email addresses, US Social Security numbers, card numbers and phone numbers. They are replaced with
        markers like <code>[REDACTED:EMAIL]</code>. Answers are scanned the same way on the way back.
      </p>
      <p>
        This is pattern matching, not a guarantee. It will miss secrets that do not look like these formats, and it
        can occasionally mask a harmless number. Do not rely on it as your only protection for regulated data. It is
        on by default; send <code>&quot;privacy_redaction&quot;: false</code> only when you need the raw text to
        reach the models.
      </p>

      <h2 id="local-only">Local-only mode</h2>
      <p>
        With <code>&quot;local_only&quot;: true</code>, nothing is sent to an outside provider. The answer comes from
        MultiLLM&apos;s own small model running on its servers, with at most 2 bots, and any provider keys on your
        account are not used.
      </p>
      <ul>
        <li>
          Choose it when the prompt must not leave MultiLLM&apos;s infrastructure. The model is far smaller than the
          hosted frontier models, so expect shorter, simpler answers.
        </li>
        <li>You can save it as an account default in Dashboard → Settings; a request flag turns it on for one call.</li>
        <li>It still costs one credit, and it is not affected by the overall daily provider budget.</li>
      </ul>

      <h2 id="projects">Client projects</h2>
      <p>
        Agencies can keep each client&apos;s usage apart. Create projects in{" "}
        <Link href="/dashboard/projects">Dashboard → Projects</Link>, then pass the project&apos;s ID as{" "}
        <code>project_id</code> on each request. Queries are tagged to the project, so Analytics can report per client.
      </p>
      <ul>
        <li>
          Active projects allowed per plan: Free {limit(CLIENT_PROJECT_LIMITS.free)}, Pro{" "}
          {limit(CLIENT_PROJECT_LIMITS.pro)}, Enterprise {limit(CLIENT_PROJECT_LIMITS.enterprise)}.
        </li>
        <li>
          A <code>project_id</code> that is not yours, or belongs to an inactive project, is silently ignored and the
          response shows <code>&quot;project_id&quot;: null</code>. Check that field if tagging matters to you.
        </li>
      </ul>

      <h2 id="teams">Teams</h2>
      <p>
        Invite colleagues from <Link href="/dashboard/team">Dashboard → Team</Link>. Everyone on a team shares the
        owner&apos;s plan, credits and projects.
      </p>
      <ul>
        <li>
          Seats per plan: Free {limit(TEAM_SEAT_LIMITS.free)}, Pro {limit(TEAM_SEAT_LIMITS.pro)}, Enterprise{" "}
          {limit(TEAM_SEAT_LIMITS.enterprise)}. Inviting beyond the limit returns <code>402</code> with{" "}
          <code>SEAT_LIMIT_REACHED</code>.
        </li>
        <li>
          Roles: <strong>owner</strong> and <strong>admin</strong> can manage members, projects and API keys;{" "}
          <strong>members</strong> can run queries and see the team&apos;s projects.
        </li>
        <li>
          A member&apos;s queries spend the <em>owner&apos;s</em> credits, and each query records who asked. API keys
          always bill the owner.
        </li>
        <li>Invitations expire after 7 days. A member can leave a team at any time.</li>
      </ul>

      <h2 id="reading">Reading a result</h2>
      <ul>
        <li>
          Treat <code>metrics.accuracy</code> as a relative quality signal between candidates, not as the probability
          the answer is correct.
        </li>
        <li>
          When it matters, compare <code>_candidates</code>. Strong disagreement between models is useful information
          that a single-model answer would hide.
        </li>
        <li>
          Check <code>provider_failures</code>. An answer built from one surviving model is less cross-checked than one
          built from four.
        </li>
        <li>
          Use <code>deep_review_confidence</code> (Pro and Enterprise) for a single number to threshold on, for example
          to route low-confidence answers to a person.
        </li>
      </ul>

      <h2 id="faq">Common questions</h2>

      <h3>Which models does it use?</h3>
      <p>
        It draws on several providers (OpenAI-compatible endpoints, Google Gemini, Mistral and Groq at the time of
        writing). Which ones answered a given query is in <code>metrics.providers_used</code>, and{" "}
        <code>GET /api/query</code> lists what is currently configured.
      </p>

      <h3>Can I use my own provider keys?</h3>
      <p>
        Yes. Provider keys attached to your account are encrypted at rest, decrypted only for the duration of a
        request, and used instead of MultiLLM&apos;s own keys for that provider. There is no self-service screen for
        adding them yet; ask us and we will connect them for you.
      </p>

      <h3>Is there an official SDK?</h3>
      <p>
        Not yet. The API is plain JSON over HTTPS, so any HTTP client works; the samples in these docs use{" "}
        <code>curl</code>, Python&apos;s <code>requests</code> and JavaScript&apos;s <code>fetch</code>.
      </p>

      <h3>Why did my request return 429 when I am well under my limit?</h3>
      <p>
        Most often the key was not recognised and the call ran as an anonymous visitor (3 requests per minute). See{" "}
        <Link href="/docs/authentication#invalid">Authentication</Link>.
      </p>

      <h3>Where do my prompts go?</h3>
      <p>
        Prompts are forwarded to the model providers that answer them and are subject to those providers&apos; own
        terms; with privacy redaction on, sensitive-looking patterns are masked first. For signed-in and API-key
        requests, the prompt and answer are also saved to your account&apos;s history. Use local-only mode when a
        prompt must stay on MultiLLM&apos;s servers.
      </p>

      <h3>How do I get help?</h3>
      <p>
        Email us from the <Link href="/pricing">pricing</Link> page and include the <code>request_id</code> from the
        response or its <code>x-request-id</code> header.
      </p>
    </>
  );
}
