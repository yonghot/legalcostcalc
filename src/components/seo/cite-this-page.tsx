"use client";

import { useState } from "react";
import { BUTTON_TEXT } from "@/lib/utils/styles";

/** The citation as a line a reader can also select by hand, and a button that copies it. */
export function CiteThisPage({ citation }: { citation: string }) {
  const [copied, setCopied] = useState(false);

  const copy = async () => {
    try {
      await navigator.clipboard.writeText(citation);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard denied: the line above can still be selected.
    }
  };

  return (
    <div className="mt-4">
      <p className="max-w-read text-sm text-slate-600 [overflow-wrap:anywhere]">Cite this page: {citation}</p>
      <button type="button" onClick={copy} className={BUTTON_TEXT}>
        <span aria-live="polite">{copied ? "Copied" : "Copy citation"}</span>
      </button>
    </div>
  );
}
