import Link from "next/link";
import { CONTACT_EMAIL } from "@/lib/contact";

export const metadata = {
  title: "Terms",
  description: "The terms for using MultiLLM, an early-stage service. Draft pending legal review.",
  alternates: { canonical: "/terms" },
  // Draft with open placeholders: keep it out of search until a lawyer has signed it off.
  robots: { index: false, follow: true },
};

const LAST_UPDATED = "13 December 2026";

// Note: This is a draft pending legal review. The Open marker is kept for items still awaiting lawyer sign-off.
function Open({ children }: { children: React.ReactNode }) {
  return (
    <mark className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[0.85em] text-amber-900">[{children}]</mark>
  );
}

export default function TermsPage() {
  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <article className="prose prose-neutral max-w-none prose-headings:scroll-mt-20 prose-code:before:content-none prose-code:after:content-none prose-code:bg-ink-100 prose-code:rounded prose-code:px-1.5 prose-code:py-0.5 prose-code:font-medium prose-code:text-[0.85em] prose-a:text-accent-500 prose-a:no-underline hover:prose-a:underline">
        <div
          role="note"
          className="not-prose mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900"
        >
          <p className="font-semibold">Draft. Pending legal review.</p>
          <p className="mt-1">
            These terms are written in plain language by the person who runs MultiLLM. They have not been reviewed by a
            lawyer, and the items shown <Open>like this</Open> are still open. Please do not rely on them as a finished
            contract.
          </p>
        </div>

        <h1>Terms of use</h1>
        <p className="lead">
          MultiLLM is an early-stage, pre-launch service. Please read these terms before you create an account or send a
          prompt. Last updated {LAST_UPDATED}.
        </p>

        <h2 id="who">1. Who runs this</h2>
        <p>
          MultiLLM is run by an individual developer based in Budapest, Hungary. <Open>Legal entity name, registration
          number and registered address to be added once the business is set up</Open>. Until then, the contact for
          everything in these terms is{" "}
          {CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : <>the contact link in the footer</>}.
        </p>

        <h2 id="service">2. What the service is, and its state</h2>
        <p>
          MultiLLM sends your prompt to several large language models, scores the answers and merges them into one
          response. It is early-stage software. It may be slow, change without notice, lose features, have bugs or go
          offline. There is no uptime commitment and no support commitment. Where a paid plan is described on the site,
          these terms do not yet set its price or service level; any such plan will be agreed separately.
        </p>

        <h2 id="accounts">3. Your account</h2>
        <p>
          You need an account to get answers. Give a real email address, keep your password and any MultiLLM API keys
          secret, and tell us if you think they were exposed. You are responsible for what happens under your account.
          You must be at least 18, or the age of majority where you live, to use the service. You can delete your
          account and saved data in Settings; see the <Link href="/privacy">privacy page</Link> for what that removes.
        </p>

        <h2 id="keys">4. Your own provider keys</h2>
        <p>
          MultiLLM runs on your own provider keys (bring your own key). Your keys are stored encrypted and used only to
          call the providers you chose on your behalf. The provider bills you directly under your agreement with them.
          MultiLLM does not pay for your usage, does not cap your provider spend, and is not responsible for charges you
          run up, including through a bug, a loop in your own code or a leaked key. Set spending limits with your
          provider.
        </p>

        <h2 id="confidential">5. Do not send confidential or regulated data</h2>
        <p>
          Your prompts are forwarded to third-party model providers such as OpenAI-compatible services (including
          OpenRouter), Google Gemini, Mistral and Groq, each under its own terms and retention rules. See the{" "}
          <Link href="/legal/subprocessors">subprocessor list</Link> and the <Link href="/privacy">privacy page</Link>.
          Do not submit passwords, secrets, special-category personal data, client-confidential material, trade secrets
          or anything you are not allowed to share with those providers. Automatic redaction is on by default but is
          pattern-based and will miss things. You decide what you send.
        </p>

        <h2 id="outputs">6. Answers can be wrong</h2>
        <p>
          Language models make mistakes, and combining several of them does not remove that. MultiLLM gives no guarantee
          that an answer is accurate, complete, current, unbiased or fit for any purpose. Scores, confidence figures and
          claim checks are aids, not proof. Our first published evaluation was inconclusive; you can read it on the{" "}
          <Link href="/test-results">test results</Link> page. Check anything that matters yourself, and do not rely on
          the output for medical, legal, financial or safety decisions.
        </p>

        <h2 id="use">7. Acceptable use</h2>
        <p>Do not use MultiLLM to:</p>
        <ul>
          <li>break the law or someone else&apos;s rights, or to produce content that does;</li>
          <li>attack, overload or probe the service, or get around its rate limits or access controls;</li>
          <li>use a provider key you do not have the right to use;</li>
          <li>resell or white-label the service without written agreement;</li>
          <li>send malware, spam, or material meant to deceive or harass people;</li>
          <li>use it where the provider terms you rely on forbid it.</li>
        </ul>
        <p>You must also follow the terms and usage policies of each provider whose key you add.</p>

        <h2 id="content">8. Your content</h2>
        <p>
          You keep whatever rights you have in your prompts and in the answers you receive. You give MultiLLM the
          permission it needs to process them in order to run the service for you: sending them to the providers you
          chose, storing them in your history if you are signed in, and showing them to anyone you share a link with.{" "}
          <Open>Owner to confirm whether saved prompts are ever used for the training feature, then state it here;
          lawyer to confirm this licence wording</Open>
        </p>

        <h2 id="suspension">9. Changes, suspension and ending</h2>
        <p>
          We may change or stop the service, or limit or suspend an account that breaks these terms or puts the service
          at risk. You can stop using it and delete your account at any time. Terms that by their nature should survive
          (liability, governing law) do.
        </p>

        <h2 id="liability">10. Liability</h2>
        <p>
          The service is provided &ldquo;as is&rdquo; and &ldquo;as available&rdquo;, free of charge at this stage, with
          no warranties beyond those the law does not allow us to exclude. Nothing here limits liability that cannot be
          limited by law, including for intent or gross negligence. <Open>Lawyer to draft the liability cap and the
          exclusion of indirect loss under Hungarian law, and to confirm what applies to consumers versus businesses</Open>
        </p>

        <h2 id="law">11. Governing law and disputes</h2>
        <p>
          <Open>Lawyer to confirm governing law (expected: Hungarian law) and venue (expected: Budapest courts), without
          taking away mandatory consumer rights in your country of residence</Open>
        </p>

        <h2 id="changes">12. Changes to these terms</h2>
        <p>
          If these terms change in a way that matters, we will update the date at the top and, for signed-in users, say
          so in the product or by email. Continuing to use MultiLLM after that means you accept the new version.
        </p>

        <h2 id="contact">13. Contact</h2>
        <p>
          Questions, complaints or deletion requests:{" "}
          {CONTACT_EMAIL ? <a href={`mailto:${CONTACT_EMAIL}`}>{CONTACT_EMAIL}</a> : <>use the contact link in the footer</>}.
        </p>
      </article>
    </div>
  );
}
