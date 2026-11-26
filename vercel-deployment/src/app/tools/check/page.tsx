import Link from "next/link";
import CheckRunner from "@/components/check/CheckRunner";

export const metadata = {
  title: "Check a draft",
  description:
    "Paste an AI answer or a draft and see which claims hold up, claim by claim, with the quote that backs each one.",
  alternates: { canonical: "/tools/check" },
};

export default function CheckPage() {
  return (
    <div className="mx-auto max-w-2xl px-4 py-12 sm:px-6 sm:py-16">
      <Link href="/tools" className="text-sm text-ink-500 hover:text-ink-700">
        ← All tools
      </Link>
      <h1 className="mt-4 text-3xl font-semibold tracking-tight text-ink-700">Check a draft</h1>
      <p className="mt-2 text-ink-500">
        Paste an AI answer or a draft you are about to send. It is split into claims and each one is checked by a few
        models independently. Paste the sources it should rest on and a claim only counts as supported when a model can
        quote it back from them.
      </p>
      <p className="mt-2 text-sm text-ink-500">
        It is slower than a spell-check and it can still be wrong, including all the models at once. It shows you where
        to look. It does not replace reading the draft.
      </p>
      <div className="mt-8">
        <CheckRunner />
      </div>
    </div>
  );
}
