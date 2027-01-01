"use client";

import { useRef, type ReactNode } from "react";
import { Label } from "@/components/ui/label";
import { MissingChoice, missingProps } from "@/components/shared/missing-choice";
import { MAX_QUOTE, money, type CalcMode, type EntryBox, type EntryProblem } from "@/lib/calculator-answer";
import { useEarlyInput } from "@/lib/hooks/use-early-input";
import type { FilingFee } from "@/lib/services/official-facts-service";
import type { PostedFees } from "@/lib/types/posted-fees";
import { proseState } from "@/lib/utils/format";
import { BUTTON_OUTLINE, FOCUS_RING } from "@/lib/utils/styles";
import { HOUR_STEPS, MAX_HOURS, MAX_RATE } from "@/lib/utils/time-cost";

const upTo = (max: number) => max.toLocaleString("en-US");
const MESSAGES: Record<EntryBox, Record<EntryProblem["reason"], string>> = {
  hours: { missing: "Enter the number of hours.", invalid: `Enter a number of hours above 0, up to ${upTo(MAX_HOURS)}.` },
  rate: { missing: "Enter an hourly rate.", invalid: `Enter a rate above 0, up to $${upTo(MAX_RATE)} an hour.` },
  quote: { missing: "Enter the flat fee.", invalid: `Enter an amount above 0, up to $${upTo(MAX_QUOTE)}.` },
};

const MODES: readonly (readonly [CalcMode, string])[] = [
  ["hours", "By the hour"],
  ["quote", "A flat fee"],
];

export const CHOICE = "flex min-h-11 cursor-pointer items-center gap-2 text-base text-slate-900";
export const DOT = `size-5 shrink-0 accent-teal-700 ${FOCUS_RING}`;

function Choices({ field, legend, children }: { field: string; legend: string; children: ReactNode }) {
  return (
    <fieldset data-visit-field={field} className="min-w-0">
      <legend className="mb-1 text-base font-semibold text-slate-900">{legend}</legend>
      <div className="flex flex-wrap gap-x-6">{children}</div>
    </fieldset>
  );
}

interface AmountProps {
  id: EntryBox;
  label: string;
  prefix?: string;
  value: string;
  problem: EntryProblem | null;
  onType: (box: EntryBox, value: string) => void;
}

function Amount({ id, label, prefix, value, problem, onType }: AmountProps) {
  const wrong = problem?.box === id ? problem : null;
  return (
    <div className="space-y-2">
      <Label htmlFor={id} className="text-base font-semibold text-slate-900">
        {label}
      </Label>
      <div className="flex h-11 items-center rounded-md border border-slate-300 bg-white focus-within:border-teal-600 focus-within:ring-1 focus-within:ring-teal-600">
        {prefix && <span className="select-none pl-3 text-base text-slate-600">{prefix}</span>}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => onType(id, e.target.value)}
          className="h-full min-w-0 flex-1 rounded-md bg-transparent px-3 text-base tabular-nums text-slate-900 outline-none"
          {...missingProps(id, Boolean(wrong))}
        />
      </div>
      {wrong && <MissingChoice id={id}>{MESSAGES[id][wrong.reason]}</MissingChoice>}
    </div>
  );
}

interface FilingChoiceProps {
  fees: readonly FilingFee[];
  filing: string;
  onFiling: (id: string) => void;
}

interface KindChoiceProps {
  legend: string;
  kinds: readonly { id: string; label: string }[];
  filing: string;
  onFiling: (id: string) => void;
}

function KindChoice({ legend, kinds, filing, onFiling }: KindChoiceProps) {
  return (
    <Choices field="filing" legend={legend}>
      {kinds.map(({ id, label }, index) => (
        <label key={id} htmlFor={`filing-${id}`} className={CHOICE}>
          <input
            type="radio"
            form="case-form"
            id={`filing-${id}`}
            name="filing"
            value={id}
            checked={kinds.some((kind) => kind.id === filing) ? filing === id : index === 0}
            onChange={() => onFiling(id)}
            className={DOT}
          />
          {label}
        </label>
      ))}
    </Choices>
  );
}

/** "Chapter 7 filing fee" → "Chapter 7"; "Court filing fee, no minor children" → "No minor children". */
const filingName = (label: string): string =>
  label.replace(/ filing fee$/, "").replace(/^[\w ]+ fee, (.)/, (_, first: string) => first.toUpperCase());

/** Which filing, where there is more than one; an empty marked box otherwise. */
export function FilingChoice({ fees, filing, onFiling }: FilingChoiceProps) {
  if (fees.length < 2) return <div hidden data-visit-field="filing" />;
  return <KindChoice legend="Which filing?" kinds={fees.map(({ id, label }) => ({ id, label: filingName(label) }))} filing={filing} onFiling={onFiling} />;
}

interface HoursFieldProps {
  value: string;
  problem: EntryProblem | null;
  onType: (box: EntryBox, value: string) => void;
}

/** The hours box with its round-number steps. */
export function HoursField({ value, problem, onType }: HoursFieldProps) {
  return (
    <>
      <Amount id="hours" label="How many hours?" value={value} problem={problem} onType={onType} />
      <p className="text-sm text-slate-600">A quote or a fee agreement may name the hours. No idea? Try 5, 10, 20 or 40:</p>
      <div className="grid grid-cols-4 gap-2">
        {HOUR_STEPS.map((step) => (
          <button key={step} type="button" aria-label={`${step} hours`} onClick={() => onType("hours", String(step))} className={BUTTON_OUTLINE}>
            {step}
          </button>
        ))}
      </div>
    </>
  );
}

interface CaseChooserProps {
  fees: readonly FilingFee[];
  /** The kinds of papers a flat fee can be for, where nothing is filed. */
  papers: readonly { id: string; label: string }[];
  posted: PostedFees | null;
  filing: string;
  mode: CalcMode;
  hours: string;
  rate: string;
  quote: string;
  stateName: string;
  ownRate: boolean;
  problem: EntryProblem | null;
  onFiling: (id: string) => void;
  onMode: (mode: CalcMode) => void;
  onType: (box: EntryBox, value: string) => void;
}

/** What the visitor brings to the calculation: the filing, the hours or a quote, and the rate. */
export function CaseChooser({ fees, papers, posted, filing, mode, hours, rate, quote, stateName, ownRate, problem, onFiling, onMode, onType }: CaseChooserProps) {
  const root = useRef<HTMLDivElement>(null);
  useEarlyInput(root);

  // A box that is not shown stays in the page: the visit events count a field's place among all of them.
  return (
    <div ref={root} className="space-y-4">
      {/* When Back loads the page anew, Chrome refills the radios alone, except in a form with autocomplete="off". */}
      <form id="case-form" method="dialog" autoComplete="off" hidden />
      <FilingChoice fees={fees} filing={filing} onFiling={onFiling} />
      <Choices field="mode" legend="How does the lawyer charge?">
        {MODES.map(([option, label]) => (
          <label key={option} htmlFor={`mode-${option}`} className={CHOICE}>
            <input
              type="radio"
              form="case-form"
              id={`mode-${option}`}
              name="mode"
              value={option}
              checked={mode === option}
              onChange={() => onMode(option)}
              className={DOT}
            />
            {label}
          </label>
        ))}
      </Choices>

      <div data-visit-field="hours" hidden={mode !== "hours"} className="space-y-2">
        <HoursField value={hours} problem={problem} onType={onType} />
      </div>

      <div data-visit-field="rate" hidden={mode !== "hours"} className="space-y-2">
        <Amount id="rate" label="Hourly rate" prefix="$" value={rate} problem={problem} onType={onType} />
        {stateName && (
          <p className="text-sm text-slate-600">
            {ownRate ? "Your rate." : `Filled in with the average in ${proseState(stateName)} over all kinds of legal work. Change it if you know the rate.`}
          </p>
        )}
      </div>

      {papers.length > 0 && (
        <div hidden={mode !== "quote"}>
          <KindChoice legend="Which papers?" kinds={papers} filing={filing} onFiling={onFiling} />
        </div>
      )}

      <div data-visit-field="quote" hidden={mode !== "quote"} className="space-y-2">
        <Amount id="quote" label="How much is the flat fee?" prefix="$" value={quote} problem={problem} onType={onType} />
        {fees.length > 0 && <p className="text-sm text-slate-600">Leave out the court&apos;s filing fee: it is added.</p>}
        {posted && (
          <>
            <p className="text-sm text-slate-600">
              {`No quote yet? Try a low, a middle or a high one of ${posted.firms} ${posted.name}:`}
            </p>
            <div className="grid grid-cols-3 gap-2">
              {[posted.low, posted.middle, posted.high].map((price) => (
                <button key={price} type="button" onClick={() => onType("quote", String(price))} className={BUTTON_OUTLINE}>
                  {money(price)}
                </button>
              ))}
            </div>
          </>
        )}
      </div>
    </div>
  );
}
