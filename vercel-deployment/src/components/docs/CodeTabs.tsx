"use client";

import { useState } from "react";
import { Check, Copy } from "lucide-react";

export interface CodeSample {
  label: string;
  code: string;
}

/**
 * One code block, or several languages behind tabs. Plain text on purpose --
 * no syntax-highlighting dependency for samples this short, and a copy button
 * matters more than colour for something people paste into a terminal.
 */
export default function CodeTabs({ samples }: { samples: CodeSample[] }) {
  const [active, setActive] = useState(0);
  const [copied, setCopied] = useState(false);
  const current = samples[active] ?? samples[0];

  async function copy() {
    try {
      await navigator.clipboard.writeText(current.code);
      setCopied(true);
      setTimeout(() => setCopied(false), 1500);
    } catch {
      // Clipboard can be blocked (insecure context, permissions); the text is
      // still selectable, so failing quietly is better than a thrown error.
    }
  }

  return (
    <div className="not-prose my-5 rounded-xl overflow-hidden bg-[#0a0a0a] ring-1 ring-[rgb(255_255_255/0.1)]">
      <div className="flex items-center justify-between border-b border-[rgb(255_255_255/0.1)] pl-2 pr-3">
        <div role="tablist" className="flex">
          {samples.length > 1 ? (
            samples.map((s, i) => (
              <button
                key={s.label}
                role="tab"
                aria-selected={i === active}
                onClick={() => setActive(i)}
                className={`px-3 py-2.5 text-xs font-medium transition-colors ${
                  i === active ? "text-[#ededed] border-b-2 border-[#a1a1a1]" : "text-[#a1a1a1] hover:text-[#ededed]"
                }`}
              >
                {s.label}
              </button>
            ))
          ) : (
            <span className="px-3 py-2.5 text-xs font-medium text-[#a1a1a1]">{current.label}</span>
          )}
        </div>
        <button
          onClick={copy}
          aria-label="Copy code"
          className="flex items-center gap-1.5 text-xs text-[#a1a1a1] hover:text-[#ededed] transition-colors py-2"
        >
          {copied ? <Check className="w-3.5 h-3.5 text-emerald-400" /> : <Copy className="w-3.5 h-3.5" />}
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="overflow-x-auto p-4 text-[13px] leading-relaxed text-[#ededed]">
        <code>{current.code}</code>
      </pre>
    </div>
  );
}
