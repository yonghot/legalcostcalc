"use client";

import { X } from "lucide-react";
import { BUTTON_TEXT, FOCUS_RING } from "@/lib/utils/styles";

interface ContinueBannerProps {
  onApply: () => void;
  onDismiss: () => void;
  className?: string;
}

/** Offers the saved selector values again; dismissing fires no event and deletes nothing. */
export function ContinueBanner({ onApply, onDismiss, className }: ContinueBannerProps) {
  return (
    <div role="status" className={`flex flex-wrap items-center gap-x-4 ${className ?? ""}`}>
      <p className="text-sm text-slate-700">You have a previous calculation saved.</p>{" "}
      <button type="button" onClick={onApply} className={BUTTON_TEXT}>
        Continue where you left off
      </button>
      <button
        type="button"
        onClick={onDismiss}
        aria-label="Dismiss"
        className={`inline-flex min-h-11 min-w-11 items-center justify-center rounded-md text-slate-600 hover:text-slate-900 ${FOCUS_RING}`}
      >
        <X className="h-4 w-4" aria-hidden="true" />
      </button>
    </div>
  );
}
