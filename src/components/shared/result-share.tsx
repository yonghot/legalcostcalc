"use client";

import { useState, useCallback, useEffect } from "react";
import { usePathname } from "next/navigation";
import { BUTTON_TEXT } from "@/lib/utils/styles";
import { trackEvent } from "@/lib/analytics";
import { CANONICAL_ORIGIN } from "@/lib/seo";

interface ResultShareProps {
  /** calc_type for the result_share event, e.g. "divorce" or "settlement_estimator". */
  calcType: string;
  className?: string;
}

export function ResultShare({ calcType, className }: ResultShareProps) {
  const pathname = usePathname();
  const [copied, setCopied] = useState(false);
  const [canWebShare, setCanWebShare] = useState(false);

  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setCanWebShare(typeof navigator !== "undefined" && typeof navigator.share === "function");
  }, []);

  // The clean path only: no input or result state may ever reach a URL (sensitive site, K58).
  const shareUrl = `${CANONICAL_ORIGIN}${pathname}`;

  const handleCopyLink = useCallback(async () => {
    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Clipboard denied: nothing to show.
    }
    trackEvent("result_share", { calc_type: calcType, method: "copy_link" });
  }, [shareUrl, calcType]);

  const handleWebShare = useCallback(async () => {
    try {
      await navigator.share({ url: shareUrl });
      trackEvent("result_share", { calc_type: calcType, method: "web_share" });
    } catch {
      // Cancelled share: no event.
    }
  }, [shareUrl, calcType]);

  return (
    <div className={`flex flex-wrap items-center gap-x-6 ${className ?? ""}`}>
      <button type="button" onClick={handleCopyLink} className={BUTTON_TEXT}>
        {copied ? "Link copied" : "Copy link to this result"}
      </button>
      {canWebShare && (
        <button type="button" onClick={handleWebShare} className={BUTTON_TEXT}>
          Share
        </button>
      )}
    </div>
  );
}
