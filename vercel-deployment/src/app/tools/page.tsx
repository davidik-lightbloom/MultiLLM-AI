import Link from "next/link";
import { ArrowRight } from "lucide-react";
import { TOOLS } from "@/lib/tools";

export const metadata = {
  title: "Tools",
  description: "Fact-check a claim, rewrite a message, or compare two options, each answered by several models at once.",
  alternates: { canonical: "/tools" },
};

export default function ToolsIndex() {
  return (
    <div className="mx-auto max-w-4xl px-4 py-12 sm:px-6 sm:py-16">
      <p className="eyebrow mb-3">Tools</p>
      <h1 className="text-3xl font-semibold tracking-tight text-ink-700">Start with a task, not a blank box.</h1>
      <p className="mt-2 max-w-2xl text-ink-500">
        Each tool asks a few focused questions and sends one well-formed prompt to several models at once. You get the
        merged answer, and you can open every model&apos;s own answer to see where they differ. You need a free account and at least one provider key of your own.
      </p>

      <div className="mt-10 grid gap-4 sm:grid-cols-3">
        {TOOLS.map((tool) => (
          <Link
            key={tool.slug}
            href={`/tools/${tool.slug}`}
            className="surface group flex flex-col p-5 transition-colors hover:border-ink-300"
          >
            <h2 className="font-semibold tracking-tight text-ink-700">{tool.title}</h2>
            <p className="mt-1.5 flex-1 text-sm text-ink-500">{tool.tagline}</p>
            <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-ink-700">
              Open <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
            </span>
          </Link>
        ))}
        <Link
          href="/tools/check"
          className="surface group flex flex-col p-5 transition-colors hover:border-ink-300"
        >
          <h2 className="font-semibold tracking-tight text-ink-700">Check a draft</h2>
          <p className="mt-1.5 flex-1 text-sm text-ink-500">
            Paste an AI answer and the sources it should rest on. Each claim is checked, with the quote that backs it.
          </p>
          <span className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-ink-700">
            Open <ArrowRight className="h-4 w-4 transition-transform group-hover:translate-x-0.5" />
          </span>
        </Link>
      </div>
    </div>
  );
}
