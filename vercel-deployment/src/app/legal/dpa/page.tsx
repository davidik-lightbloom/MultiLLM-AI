import Link from "next/link";
import { LAST_REVIEWED, SUBPROCESSORS } from "@/lib/subprocessors";

export const metadata = {
  title: "Draft data processing agreement",
  description: "A draft data processing agreement for MultiLLM. Not legal advice and not yet reviewed by a lawyer.",
  alternates: { canonical: "/legal/dpa" },
  // A draft with open terms must not rank in search or be mistaken for the real thing.
  robots: { index: false, follow: false },
};

// Anything not decided yet is shown as a visible placeholder rather than filled
// with a plausible guess: a made-up notice period or governing law in a legal
// document is worse than a gap.
function Open({ children }: { children: React.ReactNode }) {
  return (
    <mark className="rounded bg-amber-100 px-1 py-0.5 font-mono text-[0.85em] text-amber-900">[{children}]</mark>
  );
}

export default function DraftDpaPage() {
  const providers = SUBPROCESSORS.filter((s) => s.group === "model_provider").map((s) => s.name);
  const core = SUBPROCESSORS.filter((s) => s.group === "core").map((s) => s.name);

  return (
    <div className="mx-auto max-w-3xl px-4 py-12 sm:px-6 sm:py-16">
      <div role="note" className="mb-8 rounded-lg border border-amber-300 bg-amber-50 p-4 text-sm text-amber-900">
        <p className="font-semibold">Draft. Not for signature.</p>
        <p className="mt-1">
          This is a working draft, not legal advice and not an offer. It has <strong>not been reviewed by a
          lawyer</strong>, and several terms are still open (shown <Open>like this</Open>). Have a qualified EU data
          protection lawyer review it before anyone relies on it. It describes how the service behaves as of{" "}
          {LAST_REVIEWED}; where the code changes, this must change with it.
        </p>
      </div>

      <article className="prose prose-neutral max-w-none prose-headings:scroll-mt-20 prose-code:before:content-none prose-code:after:content-none prose-code:bg-ink-100 prose-code:rounded prose-code:px-1.5 prose-code:py-0.5 prose-code:font-medium prose-code:text-[0.85em] prose-a:text-accent-500 prose-a:no-underline hover:prose-a:underline">
        <h1>Data Processing Agreement (draft)</h1>
        <p className="lead">
          Between the Customer and the Provider, for the MultiLLM service. It follows the structure Article 28(3) of the
          GDPR asks a processing contract to cover.
        </p>

        <h2 id="parties">1. Parties</h2>
        <ul>
          <li>
            <strong>Customer (controller):</strong> <Open>customer legal name, registered address, representative</Open>.
            If the Customer is itself processing on behalf of its own clients, the Provider acts as the Customer&apos;s
            sub-processor, and clause 7 (the Provider binds its subprocessors to terms no weaker than these) applies.
          </li>
          <li>
            <strong>Provider (processor):</strong> <Open>MultiLLM legal entity, registered address, registration number</Open>.
          </li>
          <li>
            <strong>Contact for data protection matters:</strong> <Open>address</Open>.
          </li>
        </ul>

        <h2 id="subject">2. Subject matter, duration and purpose</h2>
        <p>
          The Provider processes personal data to run the MultiLLM service for the Customer: it sends the Customer&apos;s
          prompts (and, in Check mode, drafts and pasted source passages) to AI model providers, combines or compares
          the answers, and returns the result. Processing lasts as long as the Customer has an account, plus the
          deletion period in clause 11.
        </p>

        <h2 id="data">3. Personal data and data subjects</h2>
        <p>
          The Provider does not decide what the Customer types. Typically the data is: the Customer&apos;s account details
          (email, name); and whatever personal data the Customer includes in prompts, drafts and sources. The data
          subjects are therefore the Customer&apos;s staff, and any people the Customer&apos;s content mentions.
        </p>
        <p>
          The Customer must not submit special-category data (Article 9) or criminal-offence data (Article 10) unless
          it has agreed that separately in writing <Open>decide whether this is ever permitted</Open>. Automatic masking
          of emails, keys, card numbers and similar patterns is on by default, but it is pattern matching and will miss
          things; it is not a safeguard the Customer may rely on for sensitive data.
        </p>

        <h2 id="instructions">4. Documented instructions</h2>
        <p>
          The Provider processes personal data only on the Customer&apos;s documented instructions: this agreement, the
          Customer&apos;s use of the service and API, and its settings. The Provider will tell the Customer if it believes an
          instruction breaks data protection law, unless the law forbids it.
        </p>

        <h2 id="confidentiality">5. Confidentiality</h2>
        <p>
          The Provider keeps personal data confidential and allows access only to people who need it to run the
          service and who are bound to confidentiality <Open>confirm how this is true today for a one-person company</Open>.
        </p>

        <h2 id="security">6. Security of processing</h2>
        <p>The measures below are ones that exist in the product today. The list is meant to be accurate, not impressive.</p>
        <ul>
          <li>Traffic to the service is over HTTPS, with HSTS set.</li>
          <li>
            Provider keys a Customer stores are encrypted with AES-GCM before they are saved and are decrypted only on
            the server, for the one request that uses them.
          </li>
          <li>MultiLLM API keys are stored only as a SHA-256 hash, so a key cannot be read back after it is created.</li>
          <li>
            Every table in the database has row-level security enabled; the application accesses it on the server with a
            service key that is never sent to the browser.
          </li>
          <li>Requests are rate limited per account, per key and per IP address.</li>
          <li>Masking of sensitive-looking patterns before a prompt leaves for a model provider (on by default).</li>
          <li>
            A <code>no_log</code> option keeps a request out of saved history and the answer cache. Check mode never
            saves what is pasted.
          </li>
          <li>Error reports sent to Sentry have request bodies, cookies, credential headers and query strings removed.</li>
        </ul>
        <p>
          Not recorded here, and so not promised: database encryption at rest and backup practice, access logging, and
          penetration testing <Open>confirm each, then state it or leave it out</Open>.
        </p>

        <h2 id="subprocessors">7. Subprocessors</h2>
        <p>
          The Customer gives general authorisation for the subprocessors listed on the{" "}
          <Link href="/legal/subprocessors">subprocessors page</Link>: {core.join(", ")}, and the model providers{" "}
          {providers.join(", ")}. The Provider will give the Customer <Open>notice period, e.g. N days</Open> before
          adding or replacing one, and the Customer may object on reasonable data protection grounds{" "}
          <Open>decide what happens if it objects</Open>. The Provider will bind each subprocessor to obligations no
          weaker than these, and remains responsible for them.
        </p>
        <p>
          Where the Customer brings its own provider keys, the request to that provider is made under the Customer&apos;s
          own account and terms with it, and the Provider is a conduit for the content <Open>lawyer to confirm how this
          changes the roles</Open>.
        </p>

        <h2 id="transfers">8. International transfers</h2>
        <p>
          Some subprocessors may process data outside the EEA. The Provider has not yet recorded where each one
          processes data. Transfers will rely on <Open>mechanism: adequacy decision, standard contractual clauses, or other</Open>{" "}
          once the locations are known.
        </p>

        <h2 id="rights">9. Helping with data subject requests</h2>
        <p>
          The Provider will help the Customer answer requests to exercise data protection rights, within{" "}
          <Open>time frame</Open>. Today the Customer can delete its own account in Settings, which removes the account
          and everything tied to it (saved queries, API keys, client projects, team membership, usage and email
          records). One nuance: where a team member asked a question inside the owner&apos;s account, that question stays in
          the owner&apos;s history if the team member leaves, with the name of who asked it removed.
        </p>

        <h2 id="breach">10. Personal data breaches</h2>
        <p>
          The Provider will tell the Customer without undue delay, and in any case within <Open>hours</Open> of becoming
          aware of a personal data breach, with the information the Customer needs to meet its own duties.
        </p>

        <h2 id="deletion">11. Deletion and return</h2>
        <p>
          When the Customer deletes its account, its data is deleted from the database straight away. Saved queries are
          otherwise kept until the account is deleted; there is no automatic expiry. Copies held by model providers are
          governed by their own retention rules, and backups by <Open>backup retention period</Open>. Return of data in
          another form <Open>decide: export on request, or none</Open>.
        </p>

        <h2 id="audit">12. Audits and information</h2>
        <p>
          The Provider will give the Customer the information needed to show compliance with this agreement and allow
          reasonable audits <Open>scope, frequency, who bears cost</Open>.
        </p>

        <h2 id="liability">13. Liability, term, governing law</h2>
        <p>
          <Open>liability cap, term and termination, governing law and courts. For a Hungarian company, have a Hungarian
          lawyer set these.</Open>
        </p>

        <h2 id="open">What still has to be decided before this is real</h2>
        <p>
          Every highlighted item above, the processing location of each subprocessor, each model provider&apos;s own data
          terms and whether they train on or retain what they receive, and whether the Provider can truthfully
          confirm clause 5. Until then this page is a draft and nothing here binds anyone.
        </p>
      </article>
    </div>
  );
}
