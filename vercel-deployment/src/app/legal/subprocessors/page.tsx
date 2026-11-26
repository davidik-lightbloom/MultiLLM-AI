import Link from "next/link";
import { AVAILABILITY_LABEL, GAPS_NOTICE, LAST_REVIEWED, SUBPROCESSORS } from "@/lib/subprocessors";

export const metadata = {
  title: "Subprocessors",
  description: "The services that handle customer data on MultiLLM's behalf, what each receives, and what you can control.",
  alternates: { canonical: "/legal/subprocessors" },
};

function Table({ rows }: { rows: typeof SUBPROCESSORS }) {
  return (
    <div className="not-prose overflow-x-auto">
      <table className="w-full min-w-[40rem] border-collapse text-left text-sm">
        <thead>
          <tr className="border-b border-ink-200 text-xs uppercase tracking-wider text-ink-500">
            <th className="py-2 pr-4 font-mono font-medium">Service</th>
            <th className="py-2 pr-4 font-mono font-medium">What it is used for</th>
            <th className="py-2 pr-4 font-mono font-medium">What it receives</th>
            <th className="py-2 font-mono font-medium">What you can control</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((s) => (
            <tr key={s.id} id={s.id} className="border-b border-ink-100 align-top">
              <td className="py-3 pr-4 font-medium text-ink-700">
                {s.name}
                <div className="mt-1 text-xs font-normal text-ink-400">{AVAILABILITY_LABEL[s.availability]}</div>
              </td>
              <td className="py-3 pr-4 text-ink-600">{s.purpose}</td>
              <td className="py-3 pr-4 text-ink-600">{s.receives}</td>
              <td className="py-3 text-ink-600">{s.control}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export default function SubprocessorsPage() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <article className="prose prose-neutral max-w-none prose-code:before:content-none prose-code:after:content-none prose-code:bg-ink-100 prose-code:rounded prose-code:px-1.5 prose-code:py-0.5 prose-code:font-medium prose-code:text-[0.85em] prose-a:text-accent-500 prose-a:no-underline hover:prose-a:underline">
        <h1>Subprocessors</h1>
        <p className="lead">
          These are the services that handle your data on MultiLLM&apos;s behalf. The list is written from what the code
          does. Last reviewed {LAST_REVIEWED}.
        </p>
        <p>
          <strong>What is not here yet.</strong> {GAPS_NOTICE}
        </p>
        <p>
          If you bring your own provider keys, a request to that provider is made with your key, under your account
          with them and their terms with you. MultiLLM still passes the prompt on, so the provider is listed below
          either way.
        </p>

        <h2 id="core">Platform services</h2>
        <Table rows={SUBPROCESSORS.filter((s) => s.group === "core")} />

        <h2 id="providers">Model providers</h2>
        <p>
          Which of these a request reaches depends on what is enabled for the deployment and on your plan. Masking of
          emails, keys, card numbers and similar patterns is on by default and is pattern matching, so it will miss
          things.
        </p>
        <Table rows={SUBPROCESSORS.filter((s) => s.group === "model_provider")} />

        <h2 id="no-log">Keeping a request out of storage</h2>
        <p>
          Add <code>&quot;no_log&quot;: true</code> to the request body (or send the header{" "}
          <code>x-multillm-no-log: 1</code>, which works with any OpenAI SDK through its default headers). That request
          is then not saved to your history, not given a history id, and not cached. It does not change what the model
          providers receive or what Vercel logs, and it does not apply retroactively.
        </p>

        <h2 id="changes">Changes</h2>
        <p>
          This page is the current list. The{" "}
          <Link href="/legal/dpa">draft data processing agreement</Link> has a placeholder for how much notice a
          change gets; that is not decided yet. See also <Link href="/privacy">Privacy</Link>.
        </p>
      </article>
    </div>
  );
}
