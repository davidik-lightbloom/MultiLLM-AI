"use client";

import { useEffect, useRef, useState } from "react";
import { Check, Code2 } from "lucide-react";
import { toast } from "react-hot-toast";
import { buildSnippet, SNIPPET_LABELS, type SnippetLanguage } from "@/lib/codeSnippets";

interface Props {
  prompt: string;
  mode: "fast" | "deep";
  localOnly: boolean;
}

const LANGUAGES = Object.keys(SNIPPET_LABELS) as SnippetLanguage[];

export default function CopyAsMenu({ prompt, mode, localOnly }: Props) {
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState<SnippetLanguage | null>(null);
  const rootRef = useRef<HTMLDivElement>(null);

  // Close on outside click or Escape, like any menu.
  useEffect(() => {
    if (!open) return;
    const onPointerDown = (e: MouseEvent) => {
      if (rootRef.current && !rootRef.current.contains(e.target as Node)) setOpen(false);
    };
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") setOpen(false);
    };
    document.addEventListener("mousedown", onPointerDown);
    document.addEventListener("keydown", onKey);
    return () => {
      document.removeEventListener("mousedown", onPointerDown);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const copy = async (language: SnippetLanguage) => {
    const snippet = buildSnippet(language, {
      prompt,
      mode,
      localOnly,
      // The origin the visitor is on, so a snippet copied from a preview
      // deploy targets that deploy rather than a hardcoded production URL.
      baseUrl: window.location.origin,
    });
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(language);
      setOpen(false);
      toast.success(`Copied ${SNIPPET_LABELS[language]} request. Set MULTILLM_API_KEY before running it.`);
      setTimeout(() => setCopied(null), 2000);
    } catch {
      toast.error("Couldn't copy to the clipboard");
    }
  };

  return (
    <div ref={rootRef} className="relative">
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-haspopup="menu"
        aria-expanded={open}
        className="btn-secondary px-3 py-1.5"
      >
        {copied ? <Check className="h-4 w-4" /> : <Code2 className="h-4 w-4" />}
        Copy as code
      </button>
      {open && (
        <ul
          role="menu"
          className="absolute right-0 z-10 mt-1 w-40 overflow-hidden rounded-lg border border-ink-200 bg-white py-1 shadow-md"
        >
          {LANGUAGES.map((language) => (
            <li key={language} role="none">
              <button
                type="button"
                role="menuitem"
                onClick={() => copy(language)}
                className="block w-full px-3 py-1.5 text-left text-sm text-ink-700 hover:bg-ink-50"
              >
                {SNIPPET_LABELS[language]}
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
