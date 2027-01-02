"use client";

import { useCallback, useRef, useState, type ReactNode } from "react";
import { CHOICE, DOT } from "@/components/calculator/case-chooser";
import { STATE_LABELS } from "@/components/calculator/place-lists";
import { ResultDisclaimer } from "@/components/compliance/ResultDisclaimer";
import { TermsGateRow, useTermsGate } from "@/components/compliance/TermsGate";
import { MissingChoice, missingProps } from "@/components/shared/missing-choice";
import { ResultShare } from "@/components/shared/result-share";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trackEvent } from "@/lib/analytics";
import { STATES } from "@/lib/constants/states";
import { useEarlyInput } from "@/lib/hooks/use-early-input";
import { useKept } from "@/lib/hooks/use-kept";
import { estateAnswer, estateCaption, limitLine } from "@/lib/small-estate-answer";
import type { SmallEstateChoice } from "@/lib/types/small-estate";
import { shouldFireCalculatorComplete } from "@/lib/utils/calc-funnel";
import { formatCurrency } from "@/lib/utils/format";
import { focusBox } from "@/lib/utils/focus-box";
import { revealAnswer } from "@/lib/utils/reveal-answer";
import { readTypedNumber } from "@/lib/utils/settlement-estimator";
import { checkEstate, isDeathDate, localDay, MAX_ESTATE, type EstateCheck } from "@/lib/utils/small-estate";
import { BUTTON_OUTLINE, TEXT_LINK } from "@/lib/utils/styles";
import { calcBlocked } from "@/lib/visit-events";

const CALC_TYPE = "small_estate";
const PRESS = "Check the limit and the wait";
const EXAMPLE_STATE = "AZ";
const EXAMPLE = { value: 60_000, death: "2026-11-20", house: false, will: true, spouse: false };
const EXAMPLE_DAY = "2027-01-02";

type Box = "state" | "estate_value" | "death_date" | "house" | "will" | "spouse";
const BOX_ID: Record<Box, string> = {
  state: "estate-state",
  estate_value: "estate-value",
  death_date: "estate-death",
  house: "estate-house",
  will: "estate-will",
  spouse: "estate-spouse",
};
const MISSING: Record<Box, string> = {
  state: "Select a state first.",
  estate_value: "Enter the value. Enter 0 if there is nothing to count.",
  death_date: "Enter the month, day and year.",
  house: "Choose yes or no.",
  will: "Choose yes or no.",
  spouse: "Choose yes or no.",
};
const UNREAD_VALUE = `Enter an amount from 0 to ${formatCurrency(MAX_ESTATE)}.`;
const UNREAD_DATE = "Enter a date that has passed, from 1900 on.";
const LABEL = "text-base font-semibold text-slate-900";
const HINT = "text-sm text-slate-600";
// Kept outside the component: the purity rule takes the press handler for a render.
const clock = () => Date.now();

function EstatePanel({ rule, check, kind }: { rule: SmallEstateChoice; check: EstateCheck; kind: "yours" | "example" | "pending" }) {
  const answer = estateAnswer(rule, check);
  const whose = { yours: "Your entries", example: "Example", pending: "Example, not your entries" }[kind];
  return (
    <>
      <p className="text-base text-slate-700">{`${whose}: ${estateCaption(rule, check.entries)}`}</p>
      <p className="mt-3 text-base font-semibold text-slate-900">{answer.label}</p>
      <p
        data-visit-answer={CALC_TYPE}
        className={`font-bold tabular-nums tracking-tight ${answer.words ? "text-3xl lg:text-4xl" : "text-5xl lg:text-6xl"} ${kind === "pending" ? "text-slate-600" : "text-teal-700"}`}
      >
        {answer.figure}
      </p>
      {answer.notes.map((note) => (
        <p key={note} className="mt-3 max-w-note text-base text-slate-900">{note}</p>
      ))}
      {answer.ways && (
        <div className="mt-4">
          <h3 className="text-base font-semibold text-slate-900">What is left instead</h3>
          <ul className="mt-1 max-w-note list-disc space-y-1 pl-5 text-base text-slate-900">
            {answer.ways.map((way) => (
              <li key={way}>{way}</li>
            ))}
          </ul>
        </div>
      )}
      <dl className="mt-4 divide-y divide-teal-100 border-y border-teal-100 text-base text-slate-900">
        {answer.rows.map((row) => (
          <div key={row.name} className="gap-3 py-2 min-[360px]:grid min-[360px]:grid-cols-[6.5rem_minmax(0,1fr)]">
            <dt className="text-sm leading-6 text-slate-600">{row.name}</dt>
            <dd className="min-w-0">{row.text}</dd>
          </div>
        ))}
      </dl>
      {!answer.ways && rule.form && (
        <a href={rule.form.url} target="_blank" rel="noopener noreferrer" className={`mt-4 ${BUTTON_OUTLINE}`}>
          {`Open ${rule.form.name.charAt(0).toLowerCase()}${rule.form.name.slice(1)}`}
        </a>
      )}
      <p className="mt-3 max-w-note text-sm text-slate-600">
        The holder of the property, the clerk or the court decides and can ask for more. In many states this route is closed once
        an executor or administrator has been appointed or asked for. Sources are{" "}
        <a href="#by-state" className={TEXT_LINK}>
          in the table below
        </a>
        .
      </p>
    </>
  );
}

interface YesNoProps {
  box: "house" | "will" | "spouse";
  legend: string;
  hint?: string;
  value: string;
  message: ReactNode;
  onPick: (value: string) => void;
}

function YesNo({ box, legend, hint, value, message, onPick }: YesNoProps) {
  const id = BOX_ID[box];
  return (
    <fieldset data-visit-field={box} aria-describedby={message ? `${id}-missing` : undefined} className="min-w-0">
      <legend className={LABEL}>{legend}</legend>
      {hint && <p className={`mt-1 ${HINT}`}>{hint}</p>}
      <div className="flex flex-wrap gap-x-8">
        {(["yes", "no"] as const).map((option) => (
          <label key={option} htmlFor={option === "yes" ? id : `${id}-no`} className={CHOICE}>
            <input
              type="radio"
              form="estate-form"
              id={option === "yes" ? id : `${id}-no`}
              name={id}
              value={option}
              checked={value === option}
              onChange={() => onPick(option)}
              className={DOT}
            />
            {option === "yes" ? "Yes" : "No"}
          </label>
        ))}
      </div>
      {message}
    </fieldset>
  );
}

export function SmallEstateForm({ rules }: { rules: readonly SmallEstateChoice[] }) {
  const [stateCode, setStateCode] = useKept("estate|state", "");
  const [value, setValue] = useKept("estate|value", "");
  const [death, setDeath] = useKept("estate|death", "");
  const [house, setHouse] = useKept("estate|house", "");
  const [will, setWill] = useKept("estate|will", "");
  const [spouse, setSpouse] = useKept("estate|spouse", "");
  const [check, setCheck] = useKept<EstateCheck | null>("estate|check", null);
  const [changed, setChanged] = useKept("estate|changed", false);
  const [problem, setProblem] = useState<{ box: Box; text: string } | null>(null);
  const termsGate = useTermsGate();
  const fields = useRef<HTMLDivElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const lastComplete = useRef(0);
  useEarlyInput(fields);

  const ruleOf = (code: string) => rules.find((rule) => rule.state === code);
  const rule = ruleOf(stateCode);
  const example = ruleOf(EXAMPLE_STATE)!;

  const markTouched = useCallback(() => {
    if (touched.current) return;
    touched.current = true;
    trackEvent("calc_input_start", { calc_type: CALC_TYPE });
  }, []);

  // A result never stays beside entries it was not worked out from.
  const edit = (set: (v: string) => void) => (v: string | null) => {
    markTouched();
    if (check) setChanged(true);
    setCheck(null);
    setProblem(null);
    set(v ?? "");
  };

  const stop = (reason: "missing" | "invalid", box: Box, text: string) => {
    calcBlocked(reason, box);
    setProblem({ box, text });
    focusBox(BOX_ID[box]);
  };

  function press() {
    if (!rule) return stop("missing", "state", MISSING.state);
    const empty: Box | null = !value.trim() ? "estate_value" : !death ? "death_date" : !house ? "house" : !will ? "will" : rule.spouse && !spouse ? "spouse" : null;
    if (empty) return stop("missing", empty, MISSING[empty]);
    const amount = readTypedNumber(value);
    if (!(amount <= MAX_ESTATE)) return stop("invalid", "estate_value", UNREAD_VALUE);
    const today = localDay(new Date());
    if (!isDeathDate(death, today)) return stop("invalid", "death_date", UNREAD_DATE);
    if (!termsGate.requireConsent()) return;
    markTouched();
    const spouseLimit = Boolean(rule.spouse) && spouse === "yes";
    setCheck(checkEstate(rule, { value: amount, death, house: house === "yes", will: will === "yes", spouse: spouseLimit }, today));
    setChanged(false);
    revealAnswer(answer);
    const now = clock();
    if (shouldFireCalculatorComplete(touched.current, lastComplete.current, now)) {
      lastComplete.current = now;
      // Sensitive site: no state, amount, date or answer goes into an event.
      trackEvent("calculator_complete", { calc_type: CALC_TYPE });
    }
  }

  const wrong = (box: Box) => problem?.box === box;
  const message = (box: Box) => wrong(box) && <MissingChoice id={BOX_ID[box]}>{problem!.text}</MissingChoice>;
  const checkedRule = check && ruleOf(check.state);

  return (
    <div
      className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-10"
      data-visit-calc={CALC_TYPE}
      data-visit-section="calculator"
    >
      {/* Ad-exclusion zone: fields, consent and button (docs/ad-exclusion-zones.md). */}
      <div className="min-w-0 space-y-4" data-ad-exclusion-zone="calculator-widget">
        {/* When Back loads the page anew, Chrome refills the radios alone, except in a form with autocomplete="off". */}
        <form id="estate-form" method="dialog" autoComplete="off" hidden />
        <div ref={fields} className="max-w-note space-y-4">
          <div data-visit-field="state" className="space-y-1">
            <Label htmlFor={BOX_ID.state} className={LABEL}>State where the person lived</Label>
            <Select items={STATE_LABELS} value={stateCode} onValueChange={edit(setStateCode)}>
              <SelectTrigger id={BOX_ID.state} className="border-slate-300 text-base" {...missingProps(BOX_ID.state, wrong("state"))}>
                <SelectValue placeholder="Select state..." />
              </SelectTrigger>
              <SelectContent data-visit-calc={CALC_TYPE} data-visit-field="state">
                {STATES.map((state) => (
                  <SelectItem key={state.code} value={state.code}>{state.name}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {message("state")}
            <p aria-live="polite" className="pt-1 text-base text-slate-900">
              {rule ? limitLine(rule) : "The limit and the wait show here once a state is chosen."}
            </p>
          </div>

          <div data-visit-field="estate_value" className="space-y-1">
            <Label htmlFor={BOX_ID.estate_value} className={LABEL}>What the estate is worth</Label>
            <p id="estate-value-hint" className={HINT}>
              {rule?.counts ? `What counts: ${rule.counts}${/\bliens\b/.test(rule.counts) ? " Liens are debts tied to the property, such as a car loan." : ""}` : "States count different things. Choose the state first to see which."}
            </p>
            <div className="flex h-11 items-center rounded-md border border-slate-300 bg-white focus-within:border-teal-600 focus-within:ring-1 focus-within:ring-teal-600">
              <span className="select-none pl-3 text-base text-slate-600">$</span>
              <input
                id={BOX_ID.estate_value}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={value}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => edit(setValue)(e.target.value)}
                className="h-full min-w-0 flex-1 rounded-md bg-transparent px-3 text-base tabular-nums text-slate-900 outline-none"
                aria-describedby="estate-value-hint"
                {...missingProps(BOX_ID.estate_value, wrong("estate_value"))}
              />
            </div>
            {message("estate_value")}
          </div>

          <div data-visit-field="death_date" className="space-y-1">
            <Label htmlFor={BOX_ID.death_date} className={LABEL}>Date of death</Label>
            <input
              id={BOX_ID.death_date}
              type="date"
              autoComplete="off"
              value={death}
              onChange={(e) => edit(setDeath)(e.target.value)}
              className="block h-11 w-full min-w-0 max-w-full appearance-none rounded-md border border-slate-300 bg-white px-3 text-left text-base text-slate-900 outline-none focus:border-teal-600 focus:ring-1 focus:ring-teal-600"
              {...missingProps(BOX_ID.death_date, wrong("death_date"))}
            />
            {message("death_date")}
          </div>

          <YesNo
            box="house"
            legend="Did the person own a house or land?"
            hint="Leave out one that goes straight to a co-owner or a named beneficiary. Where a state's rules do not say how they treat one, the answer says so."
            value={house}
            message={message("house")}
            onPick={edit(setHouse)}
          />
          <YesNo box="will" legend="Is there a will?" value={will} message={message("will")} onPick={edit(setWill)} />
          {rule?.spouse ? (
            <YesNo box="spouse" legend={rule.spouse.question} value={spouse} message={message("spouse")} onPick={edit(setSpouse)} />
          ) : (
            <div hidden data-visit-field="spouse" />
          )}
        </div>

        <TermsGateRow gate={termsGate} />
        <Button onClick={press} className="h-11 w-full px-6 text-base hover:bg-teal-800 sm:w-auto">
          {PRESS}
        </Button>
      </div>

      <div className="mt-6 lg:mt-0">
        <div ref={answer} className="scroll-mt-20" aria-live="polite" aria-label="Result">
          <div data-visit-section="answer" className="rounded-md bg-teal-50 p-3 sm:p-6">
            {check && checkedRule ? (
              <EstatePanel rule={checkedRule} check={check} kind="yours" />
            ) : changed ? (
              <p className="text-base text-slate-700">{`The entries have changed. Press ${PRESS} for the new result.`}</p>
            ) : (
              <EstatePanel
                rule={example}
                check={checkEstate(example, EXAMPLE, EXAMPLE_DAY)}
                kind={stateCode || value.trim() || death || house || will ? "pending" : "example"}
              />
            )}
          </div>
        </div>
        {check && (
          <div className="mt-4 space-y-4">
            <ResultShare calcType={CALC_TYPE} />
            <ResultDisclaimer quiet />
          </div>
        )}
      </div>
    </div>
  );
}
