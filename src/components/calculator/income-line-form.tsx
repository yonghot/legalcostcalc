"use client";

import { useCallback, useRef, useState } from "react";
import { STATE_LABELS } from "@/components/calculator/place-lists";
import { ResultDisclaimer } from "@/components/compliance/ResultDisclaimer";
import { TermsGateRow, useTermsGate } from "@/components/compliance/TermsGate";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { MissingChoice, missingProps } from "@/components/shared/missing-choice";
import { ResultShare } from "@/components/shared/result-share";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { trackEvent } from "@/lib/analytics";
import { money } from "@/lib/calculator-answer";
import { INCOME_LINES_SOURCE, incomeLine } from "@/lib/constants/chapter7-income";
import { STATES } from "@/lib/constants/states";
import { useEarlyInput } from "@/lib/hooks/use-early-input";
import { useKept } from "@/lib/hooks/use-kept";
import { shouldFireCalculatorComplete } from "@/lib/utils/calc-funnel";
import { formatCurrency, proseState } from "@/lib/utils/format";
import { compareIncome, MAX_HOUSEHOLD, MAX_MONTHLY_INCOME, peopleText, type IncomeCheck } from "@/lib/utils/income-line";
import { focusBox } from "@/lib/utils/focus-box";
import { revealAnswer } from "@/lib/utils/reveal-answer";
import { readTypedNumber } from "@/lib/utils/settlement-estimator";
import { TEXT_LINK } from "@/lib/utils/styles";
import { calcBlocked } from "@/lib/visit-events";

const CALC_TYPE = "chapter7_income";
const EXAMPLE = compareIncome("OH", 2, 5_000);
const HOUSEHOLDS: Record<string, string> = Object.fromEntries(
  Array.from({ length: MAX_HOUSEHOLD }, (_, i) => [String(i + 1), peopleText(i + 1)]),
);

type Box = "state" | "household" | "monthly_income";
const BOX_ID: Record<Box, string> = { state: "income-state", household: "income-household", monthly_income: "income-monthly" };
const MISSING: Record<Box, string> = {
  state: "Select a state first.",
  household: "Select the number of people.",
  monthly_income: "Enter the average income a month. Enter 0 if there was none.",
};
const UNREAD = `Enter an amount from 0 to ${formatCurrency(MAX_MONTHLY_INCOME)}.`;

const placeOf = (stateCode: string) => proseState(STATE_LABELS[stateCode]!);

function IncomePanel({ check, example = false, pending = false }: { check: IncomeCheck; example?: boolean; pending?: boolean }) {
  const whose = !example ? "Your numbers" : pending ? "Example, not your numbers" : "Example";
  return (
    <>
      <p className="text-base text-slate-700">
        {`${whose}: ${peopleText(check.people)} in ${placeOf(check.stateCode)}, ${money(check.monthly)} a month before taxes`}
      </p>
      <p className="mt-3 text-base font-semibold text-slate-900">
        {check.over ? "Over the income line by" : check.gap ? "Under the income line by" : "At the income line, a difference of"}
      </p>
      <p
        data-visit-answer={CALC_TYPE}
        className={`text-5xl font-bold tabular-nums tracking-tight lg:text-6xl ${pending ? "text-slate-600" : "text-teal-700"}`}
      >
        {money(check.gap)}
      </p>
      <FeeSchedule
        caption="The income for a year and the line it is compared with"
        rows={[
          { name: `Income for a year: ${money(check.monthly)} times 12`, amount: money(check.yearly) },
          { name: `Income line for ${peopleText(check.people)} in ${placeOf(check.stateCode)}`, amount: formatCurrency(check.line) },
        ]}
        className="mt-4"
      />
      <p className="mt-3 max-w-note text-base text-slate-700">
        {check.over ? (
          <>
            This alone does not rule out Chapter 7. For most people, a second form takes off expenses to see how much is left
            for debts. See{" "}
            <a href="#over-the-line" className={TEXT_LINK}>
              how that works
            </a>{" "}
            and{" "}
            <a href="#exceptions" className={TEXT_LINK}>
              who is not tested
            </a>
            .
          </>
        ) : (
          "At or under the line, the court's form marks no presumption of abuse and asks for no second form about expenses. A court can still question a case for other reasons."
        )}
      </p>
    </>
  );
}

export function IncomeLineForm() {
  const [stateCode, setStateCode] = useKept("income|state", "");
  const [household, setHousehold] = useKept("income|household", "");
  const [monthly, setMonthly] = useKept("income|monthly", "");
  const [check, setCheck] = useKept<IncomeCheck | null>("income|check", null);
  const [changed, setChanged] = useKept("income|changed", false);
  const [problem, setProblem] = useState<{ box: Box; text: string } | null>(null);
  const termsGate = useTermsGate();
  const fields = useRef<HTMLDivElement>(null);
  const answer = useRef<HTMLDivElement>(null);
  const touched = useRef(false);
  const lastComplete = useRef(0);
  useEarlyInput(fields);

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

  function compare() {
    const empty: Box | null = !stateCode ? "state" : !household ? "household" : !monthly.trim() ? "monthly_income" : null;
    if (empty) return stop("missing", empty, MISSING[empty]);
    const amount = readTypedNumber(monthly);
    if (!(amount <= MAX_MONTHLY_INCOME)) return stop("invalid", "monthly_income", UNREAD);
    if (!termsGate.requireConsent()) return;
    markTouched();
    setCheck(compareIncome(stateCode, Number(household), amount));
    setChanged(false);
    revealAnswer(answer);
    const now = Date.now();
    if (shouldFireCalculatorComplete(touched.current, lastComplete.current, now)) {
      lastComplete.current = now;
      // Sensitive site: no amount, state or household size goes into an event.
      trackEvent("calculator_complete", { calc_type: CALC_TYPE });
    }
  }

  const wrong = (box: Box) => problem?.box === box;
  const message = (box: Box) => wrong(box) && <MissingChoice id={BOX_ID[box]}>{problem!.text}</MissingChoice>;
  const line = stateCode && household ? incomeLine(stateCode, Number(household)) : null;

  return (
    <div
      className="lg:grid lg:grid-cols-[minmax(0,1fr)_minmax(0,1fr)] lg:gap-x-10"
      data-visit-calc={CALC_TYPE}
      data-visit-section="calculator"
    >
      {/* Ad-exclusion zone: fields, consent and button (docs/ad-exclusion-zones.md). */}
      <div className="min-w-0 space-y-4" data-ad-exclusion-zone="calculator-widget">
        <div ref={fields} className="max-w-note space-y-4">
          <div data-visit-field="state" className="space-y-1">
            <Label htmlFor={BOX_ID.state} className="text-base font-semibold text-slate-900">State</Label>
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
          </div>

          <div data-visit-field="household" className="space-y-1">
            <Label htmlFor={BOX_ID.household} className="text-base font-semibold text-slate-900">People in the household</Label>
            <p className="text-sm text-slate-600">
              The person filing, a spouse and dependents.{" "}
              <a href="#household" className={TEXT_LINK}>
                When others live there too
              </a>
            </p>
            <Select items={HOUSEHOLDS} value={household} onValueChange={edit(setHousehold)}>
              <SelectTrigger id={BOX_ID.household} className="border-slate-300 text-base" {...missingProps(BOX_ID.household, wrong("household"))}>
                <SelectValue placeholder="Select number..." />
              </SelectTrigger>
              <SelectContent data-visit-calc={CALC_TYPE} data-visit-field="household">
                {Object.entries(HOUSEHOLDS).map(([value, label]) => (
                  <SelectItem key={value} value={value}>{label}</SelectItem>
                ))}
              </SelectContent>
            </Select>
            {message("household")}
          </div>

          <p aria-live="polite" className="text-base text-slate-900">
            {line === null ? (
              "The income line shows here once both are chosen."
            ) : (
              <>
                {`Income line for ${peopleText(Number(household))} in ${placeOf(stateCode)}: `}
                <strong className="font-semibold tabular-nums">{formatCurrency(line)} a year</strong>
                {`, about ${formatCurrency(line / 12)} a month.`}
              </>
            )}
          </p>

          <div data-visit-field="monthly_income" className="space-y-1">
            <Label htmlFor={BOX_ID.monthly_income} className="text-base font-semibold text-slate-900">Average income a month, before taxes</Label>
            <p id="income-monthly-hint" className="text-sm text-slate-600">
              Add up the last six full months and divide by six. Count a spouse you live with. From a business, count the profit.
              Leave out Social Security and VA disability pay.
            </p>
            <div className="flex h-11 items-center rounded-md border border-slate-300 bg-white focus-within:border-teal-600 focus-within:ring-1 focus-within:ring-teal-600">
              <span className="select-none pl-3 text-base text-slate-600">$</span>
              <input
                id={BOX_ID.monthly_income}
                type="text"
                inputMode="decimal"
                autoComplete="off"
                value={monthly}
                onFocus={(e) => e.currentTarget.select()}
                onChange={(e) => edit(setMonthly)(e.target.value)}
                className="h-full min-w-0 flex-1 rounded-md bg-transparent px-3 text-base tabular-nums text-slate-900 outline-none"
                aria-describedby="income-monthly-hint"
                {...missingProps(BOX_ID.monthly_income, wrong("monthly_income"))}
              />
            </div>
            {message("monthly_income")}
          </div>
        </div>

        <TermsGateRow gate={termsGate} />
        <Button onClick={compare} className="h-11 w-full px-6 text-base hover:bg-teal-800 sm:w-auto">
          Compare with the line
        </Button>
      </div>

      <div className="mt-6 lg:mt-0">
        <div ref={answer} className="scroll-mt-20" aria-live="polite" aria-label="Result">
          <div data-visit-section="answer" className="rounded-md bg-teal-50 p-3 sm:p-6">
            {check ? (
              <IncomePanel check={check} />
            ) : changed ? (
              <p className="text-base text-slate-700">The entries have changed. Press Compare with the line for the new result.</p>
            ) : (
              <IncomePanel check={EXAMPLE} example pending={Boolean(stateCode || household || monthly.trim())} />
            )}
          </div>
        </div>
        {check && (
          <div className="mt-4 space-y-4">
            <ResultShare calcType={CALC_TYPE} />
            <ResultDisclaimer quiet sourceUrl={INCOME_LINES_SOURCE.url} sourceLabel="The U.S. Trustee Program's table" />
          </div>
        )}
      </div>
    </div>
  );
}
