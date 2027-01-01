"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import Link from "next/link";
import { useEarlyInput } from "@/lib/hooks/use-early-input";
import { FOCUS_RING } from "@/lib/utils/styles";
import { calcBlocked } from "@/lib/visit-events";

const STORAGE_KEY = "terms_gate_consent";

interface StoredConsent {
  accepted: true;
  acceptedAt: string; // ISO timestamp
}

function readStoredConsent(): StoredConsent | null {
  try {
    const parsed = JSON.parse(window.localStorage.getItem(STORAGE_KEY) ?? "null") as Partial<StoredConsent> | null;
    return parsed && parsed.accepted === true && typeof parsed.acceptedAt === "string"
      ? (parsed as StoredConsent)
      : null;
  } catch {
    return null;
  }
}

function writeStoredConsent(ticked: boolean): void {
  try {
    if (!ticked) window.localStorage.removeItem(STORAGE_KEY);
    else window.localStorage.setItem(STORAGE_KEY, JSON.stringify({ accepted: true, acceptedAt: new Date().toISOString() } satisfies StoredConsent));
  } catch {
    // Private mode or quota: the box stays ticked for this visit only.
  }
}

/** Consent is the visitor's own tick: no calculation runs before it, and `requireConsent` never ticks the box. */
export function useTermsGate() {
  const [hasConsented, setHasConsented] = useState<boolean | null>(null); // null until storage has been read
  const [attempts, setAttempts] = useState(0);

  useEffect(() => {
    // A box ticked before hydration has already set this; storage must not undo it.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setHasConsented((now) => now ?? Boolean(readStoredConsent()));
  }, []);

  const setTicked = useCallback((ticked: boolean) => {
    writeStoredConsent(ticked);
    setHasConsented(ticked);
  }, []);

  /** True when a calculation may run. Otherwise the row says what is missing and takes the cursor. */
  const requireConsent = useCallback(() => {
    if (hasConsented) return true;
    calcBlocked("terms", "terms");
    setAttempts((n) => n + 1);
    return false;
  }, [hasConsented]);

  // Read-only, for recalculating after a choice changes: the row is not asked for and nothing takes the cursor.
  return { hasConsented, attempts, setTicked, requireConsent, agreed: hasConsented === true };
}

export function TermsGateRow({
  gate,
  className,
}: {
  gate: Pick<ReturnType<typeof useTermsGate>, "hasConsented" | "attempts" | "setTicked">;
  className?: string;
}) {
  const { hasConsented, attempts, setTicked } = gate;
  const row = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLInputElement>(null);
  const blocked = attempts > 0 && !hasConsented;
  const pressWaits = useRef(false);
  useEarlyInput(row);

  useEffect(() => {
    if (attempts > 0) box.current?.focus();
  }, [attempts]);

  // The alert promised the estimate for this tick, so the press it turned away goes through now.
  useEffect(() => {
    if (!hasConsented || !pressWaits.current) return;
    pressWaits.current = false;
    const button = row.current?.nextElementSibling;
    if (button instanceof HTMLButtonElement) button.click();
  }, [hasConsented]);

  return (
    <div ref={row} data-compliance="terms-gate" data-visit-field="terms" className={className}>
      <label htmlFor="terms-gate-checkbox" className="flex min-h-11 cursor-pointer items-start gap-3 py-2 text-sm text-slate-700">
        <input
          ref={box}
          id="terms-gate-checkbox"
          type="checkbox"
          checked={hasConsented === true}
          aria-describedby={blocked ? "terms-gate-alert" : undefined}
          onChange={(e) => {
            pressWaits.current = blocked && e.target.checked;
            setTicked(e.target.checked);
          }}
          className={`mt-0.5 h-5 w-5 flex-shrink-0 rounded border-slate-300 accent-teal-700 ${FOCUS_RING}`}
        />
        <span>
          I agree to the{" "}
          <Link
            href="/terms"
            target="_blank"
            rel="noopener noreferrer"
            className={`rounded-sm text-teal-700 underline ${FOCUS_RING}`}
          >
            Terms of Service
          </Link>{" "}
          and understand results are estimates, not professional advice.
        </span>
      </label>
      {blocked && (
        <p id="terms-gate-alert" role="alert" className="mt-1 text-sm font-medium text-red-700">
          Tick the box above to see the estimate.
        </p>
      )}
    </div>
  );
}
