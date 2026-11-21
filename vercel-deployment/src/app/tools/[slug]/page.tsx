import Link from "next/link";
import { notFound } from "next/navigation";
import ToolRunner from "@/components/tools/ToolRunner";
import { TOOLS, getTool } from "@/lib/tools";

// Every tool is known at build time, so each page is prerendered.
export function generateStaticParams() {
  return TOOLS.map((t) => ({ slug: t.slug }));
}

// Unknown slugs 404 instead of rendering on demand.
export const dynamicParams = false;

export async function generateMetadata({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) return {};
  return { title: tool.title, description: tool.tagline, alternates: { canonical: `/tools/${tool.slug}` } };
}

export default async function ToolPage({ params }: { params: Promise<{ slug: string }> }) {
  const { slug } = await params;
  const tool = getTool(slug);
  if (!tool) notFound();

  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <Link href="/tools" className="text-sm text-ink-500 hover:text-ink-700">
        ← All tools
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink-700">{tool.title}</h1>
      <p className="mt-2 text-ink-500">{tool.description}</p>
      <div className="mt-8">
        <ToolRunner slug={tool.slug} />
      </div>
    </div>
  );
}
