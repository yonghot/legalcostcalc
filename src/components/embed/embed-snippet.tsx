"use client";

import { useState } from "react";
import { BUTTON_TEXT } from "@/lib/utils/styles";

interface EmbedSnippetProps {
  /** Path to the embeddable calculator, e.g. "/embed/california/divorce-cost". */
  embedPath: string;
  /** Canonical (full-page) path the attribution link should point to. */
  canonicalPath: string;
  /** Human label for the iframe title + link text. */
  label: string;
}

// Production origin used in the generated snippet so partners copy absolute URLs.
const SITE_ORIGIN = "https://legalcostcalc.co";

/**
 * Renders a copy-paste embed snippet: an <iframe> plus a "Powered by
 * LegalCostCalc" attribution <a> that the partner places in their PAGE HTML
 * (outside the iframe) so the backlink is SEO-visible.
 */
export function EmbedSnippet({ embedPath, canonicalPath, label }: EmbedSnippetProps) {
  const [copied, setCopied] = useState(false);

  // rel must stay nofollow ugc (never sponsored): a followed widget link is a link-scheme violation.
  const attributionHref = `${SITE_ORIGIN}${canonicalPath}?utm_source=embed&utm_medium=widget&utm_campaign=embed_snippet`;
  const iframeId = "legalcostcalc-embed";

  // allow: the frame shows share and copy buttons after a calculation.
  const snippet = `<iframe
  id="${iframeId}"
  src="${SITE_ORIGIN}${embedPath}"
  title="${label}"
  width="100%"
  height="720"
  style="border:1px solid #e2e8f0;border-radius:8px;max-width:768px;"
  loading="lazy"
  allow="clipboard-write; web-share"
></iframe>
<p style="font-size:12px;text-align:center;">
  <a href="${attributionHref}" target="_blank" rel="noopener nofollow ugc">
    Powered by LegalCostCalc
  </a>
</p>
<script>
  window.addEventListener("message", function (event) {
    if (!event.data || event.data.type !== "legalcostcalc:embed-resize") return;
    var frame = document.getElementById("${iframeId}");
    if (frame && typeof event.data.height === "number") {
      frame.style.height = event.data.height + "px";
    }
  });
</script>`;

  async function copy() {
    try {
      await navigator.clipboard.writeText(snippet);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard unavailable (e.g. insecure context) — the user can still
      // select the text manually.
    }
  }

  return (
    <div>
      <div className="flex items-center justify-between gap-4">
        <h2 className="text-xl font-semibold text-slate-900">Embed snippet</h2>
        <button type="button" onClick={copy} className={BUTTON_TEXT}>
          {copied ? "Copied" : "Copy"}
        </button>
      </div>
      <pre className="mt-3 overflow-x-auto rounded-md bg-slate-900 p-4 text-sm text-slate-100">
        <code>{snippet}</code>
      </pre>
    </div>
  );
}
