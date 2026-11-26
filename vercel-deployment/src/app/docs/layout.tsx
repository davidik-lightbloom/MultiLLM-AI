import DocsSidebar from "@/components/docs/DocsSidebar";

export const metadata = {
  title: {
    default: "Documentation",
    template: "%s — MultiLLM Docs",
  },
  description: "How to call the MultiLLM ensemble API: authentication, request and response fields, streaming, limits.",
};

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 lg:py-14 grid grid-cols-[minmax(0,1fr)] lg:grid-cols-[13rem_minmax(0,1fr)] gap-8 lg:gap-12">
      <aside className="lg:sticky lg:top-6 lg:self-start">
        <DocsSidebar />
      </aside>
      <article className="min-w-0 max-w-3xl prose prose-neutral prose-headings:scroll-mt-20 prose-code:before:content-none prose-code:after:content-none prose-code:bg-ink-100 prose-code:rounded prose-code:px-1.5 prose-code:py-0.5 prose-code:font-medium prose-code:text-[0.85em] prose-a:text-accent-500 prose-a:no-underline hover:prose-a:underline">{children}</article>
    </div>
  );
}
