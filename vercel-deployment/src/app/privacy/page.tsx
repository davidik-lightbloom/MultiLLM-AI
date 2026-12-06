import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata = {
  title: "Privacy",
  description: "What MultiLLM stores, which providers see your prompts, and how to delete your data.",
  alternates: { canonical: "/privacy" },
};

// Every statement here is taken from how the code actually behaves (see the
// docs Guides page for the redaction behaviour, api/account for deletion,
// lib/encryption.ts for key storage). Keep it that way: if behaviour changes,
// change this page in the same commit. It deliberately makes no legal-compliance
// claims and no promises about future behaviour.
const LAST_UPDATED = "22 November 2026";

export default function PrivacyPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <article className="prose prose-neutral max-w-none prose-headings:scroll-mt-20 prose-code:before:content-none prose-code:after:content-none prose-code:bg-ink-100 prose-code:rounded prose-code:px-1.5 prose-code:py-0.5 prose-code:font-medium prose-code:text-[0.85em] prose-a:text-accent-500 prose-a:no-underline hover:prose-a:underline">
        <h1>Privacy</h1>
        <p className="lead">
          This page explains what MultiLLM does with your data. MultiLLM is a beta product, so it is written to be
          specific rather than reassuring. Last updated {LAST_UPDATED}.
        </p>

        <h2 id="prompts">Your prompts go to model providers</h2>
        <p>
          MultiLLM works by sending your prompt to several AI model providers and combining their answers. The prompt
          (and the retrieved reference passages used to ground the answer) is sent to every provider that takes part
          in your request. Today those are OpenAI-compatible endpoints (including OpenRouter), Google Gemini, Mistral
          and Groq, whichever are configured at the time. Each provider handles what it receives under its own terms
          and privacy policy, which MultiLLM does not control.
        </p>
        <ul>
          <li>
            <strong>Redaction.</strong> By default, text that looks like an OpenAI-style API key, an email address, a
            US Social Security number, a card number or a phone number is masked before it leaves for a provider. This
            is pattern matching, so it will miss things. Do not rely on it for regulated or highly sensitive data. See{" "}
            <Link href="/docs/guides#privacy">the guide</Link>.
          </li>
          <li>
            <strong>Only providers you have keyed.</strong> MultiLLM has no provider accounts of its own, so a prompt
            goes only to the providers whose keys you have added. You can narrow that per request with{" "}
            <code>providers_only</code>.
          </li>
          <li>
            <strong>Your own provider keys.</strong> If you add your own keys, they are stored encrypted (AES-GCM) and
            decrypted on the server only to make your own requests.
          </li>
        </ul>

        <h2 id="stored">What MultiLLM stores</h2>
        <p>When you are signed in, or you use an API key, each query is saved to your account&apos;s history:</p>
        <ul>
          <li>the prompt and the final answer;</li>
          <li>each model&apos;s own answer with its scores, and the reference passages retrieved;</li>
          <li>timing, an estimated cost and the estimated emissions figure;</li>
          <li>the client project it was tagged to, and, on a team, which member asked.</li>
        </ul>
        <p>
          Anonymous requests (no account, no key) are not saved against anything. Saved queries are kept until you
          delete your account; there is no automatic expiry today. They are visible to you only. On a team, history is
          kept under the team owner&apos;s account, so it is shared with everyone on that team.
        </p>
        <p>
          Besides queries, MultiLLM stores your account details (email, display name, plan and
          preferences), your MultiLLM API keys (only a hash of each, so a key cannot be read back after you create it), your
          client projects and your team membership.
        </p>

        <h2 id="others">Who else handles data</h2>
        <ul>
          <li>
            <strong>Supabase</strong> stores accounts, sign-in and all the data above.
          </li>
          <li>
            <strong>Vercel</strong> hosts the app and the answer-combining service, and keeps its own standard request
            logs.
          </li>
          <li>
            <strong>Sentry</strong> receives error reports from the app so problems can be fixed. It is used for
            errors only, with performance tracing switched off. Before a report is sent, request bodies, cookies,
            credential headers and URL query strings are removed, and the answer-combining service does not attach the
            variables from the failing code (which is where your prompt and any provider keys would otherwise be).
            Reports still include technical details such as the page address and a stack trace, and an error message
            is text the code wrote, so we cannot promise it never contains anything from a request.
          </li>
          <li>
            <strong>Resend</strong> sends the few emails MultiLLM sends: a welcome message and team invitations. For this it receives your email address and the message.
          </li>
          <li>
            <strong>Rate limiting</strong> uses your IP address to apply per-minute limits. It is used for that purpose
            only and is not saved to your account or your history.
          </li>
        </ul>

        <h2 id="browser">What your browser stores</h2>
        <p>
          Signing in sets the session cookies that keep you signed in. MultiLLM does not run analytics or
          advertising trackers.
        </p>

        <h2 id="no-log">Keeping a request out of storage</h2>
        <p>
          Send <code>&quot;no_log&quot;: true</code> with a request (or the header <code>x-multillm-no-log: 1</code>) and
          that request is not saved to your history, gets no history id. It does
          not change what the model providers receive, or what Vercel logs for the request. Check mode never saves
          what you paste. The services that handle data for MultiLLM are listed on the{" "}
          <Link href="/legal/subprocessors">subprocessors page</Link>, and there is a{" "}
          <Link href="/legal/dpa">draft data processing agreement</Link> (not yet reviewed by a lawyer).
        </p>

        <h2 id="delete">Deleting your data</h2>
        <p>
          You can delete your account in <Link href="/dashboard/settings">Settings</Link>. That removes your account
          together with your saved queries, API keys, client projects and the rest of the data tied to it. Copies
          already held by the providers who answered your prompts, or in backups and logs kept by the services above,
          are governed by their own retention rules.
        </p>

        <h2 id="contact">Questions</h2>
        <p>
          {CONTACT_EMAIL ? (
            <>
              Write to <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a>.
            </>
          ) : (
            // Only reachable outside production: a production build refuses to
            // start without NEXT_PUBLIC_CONTACT_EMAIL (see next.config.js).
            <>Use the contact link in the footer.</>
          )}{" "}
          If this page ever disagrees with what the product does, that is a bug, and we would like to hear about it.
        </p>
      </article>
    </div>
  );
}
