"use client";

import { useRef } from "react";
import { CASE_NOTES, CASE_WORDS, TIER_NAMES } from "@/lib/constants/case-words";
import { useEarlyInput } from "@/lib/hooks/use-early-input";
import type { Complexity } from "@/lib/types";
import { FOCUS_RING } from "@/lib/utils/styles";

const TIERS: readonly Complexity[] = ["simple", "moderate", "complex"];

interface CaseChooserProps {
  category: string;
  value: Complexity;
  onChange: (tier: Complexity) => void;
}

/** Three native radios: which described estimate is closest. It never says which tier a real matter belongs to. */
export function CaseChooser({ category, value, onChange }: CaseChooserProps) {
  const fieldset = useRef<HTMLFieldSetElement>(null);
  useEarlyInput(fieldset);
  const words = CASE_WORDS[category];
  if (!words) return null;
  const note = CASE_NOTES[category];

  return (
    <fieldset ref={fieldset} data-visit-field="case" className="min-w-0">
      <legend className="mb-3 text-base font-semibold text-slate-900">Which is closest to your case?</legend>
      {/* When Back loads the page anew, Chrome refills the radios alone, except in a form with autocomplete="off". */}
      <form id="case-form" method="dialog" autoComplete="off" hidden />
      <div className="divide-y divide-slate-200 rounded-md border border-slate-300">
        {TIERS.map((tier) => (
          <label key={tier} htmlFor={`case-${tier}`} className="flex min-h-15 cursor-pointer items-start gap-3 p-3 sm:px-4">
            <input
              type="radio"
              form="case-form"
              id={`case-${tier}`}
              name="case-choice"
              value={tier}
              checked={value === tier}
              onChange={() => onChange(tier)}
              className={`mt-0.5 size-6 shrink-0 accent-teal-700 ${FOCUS_RING}`}
            />
            <span className="min-w-0 flex-1">
              <span className="flex items-baseline justify-between gap-3">
                <span className="text-base font-semibold text-slate-900">{words[tier].title}</span>{" "}
                <span className="shrink-0 text-sm text-slate-600">{TIER_NAMES[tier]}</span>
              </span>{" "}
              <span className="block text-sm text-slate-600">
                {words[tier].kind ? `${words[tier].kind}. ${words[tier].includes}` : words[tier].includes}
              </span>
            </span>
          </label>
        ))}
      </div>
      {note && <p className="mt-2 max-w-note text-sm text-slate-700">{note}</p>}
    </fieldset>
  );
}
