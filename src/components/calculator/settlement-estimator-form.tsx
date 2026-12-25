"use client";

import { useState, useId, useRef, useCallback } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  estimateSettlementNet,
  readTypedNumber,
  DEFAULT_CONTINGENCY_PCT,
  type SettlementEstimatorError,
  type SettlementEstimatorInput,
  type SettlementEstimatorOutput,
} from "@/lib/utils/settlement-estimator";
import { useEarlyInput } from "@/lib/hooks/use-early-input";
import { useKept } from "@/lib/hooks/use-kept";
import { formatCurrency } from "@/lib/utils/format";
import { revealAnswer } from "@/lib/utils/reveal-answer";
import { TEXT_LINK } from "@/lib/utils/styles";
import { useTermsGate, TermsGateRow } from "@/components/compliance/TermsGate";
import { ResultDisclaimer } from "@/components/compliance/ResultDisclaimer";
import { SETTLEMENT_CONTINGENCY_FIGURE } from "@/lib/constants/figures";
import { trackEvent } from "@/lib/analytics";
import { shouldFireCalculatorComplete } from "@/lib/utils/calc-funnel";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { MissingChoice, missingProps } from "@/components/shared/missing-choice";
import { ResultShare } from "@/components/shared/result-share";
import { EmailMyResults } from "@/components/shared/email-my-results";

// calc_type slug for this calculator's analytics events.
const CALC_TYPE = "settlement_estimator";

const EXAMPLE: SettlementEstimatorInput = { grossSettlement: 100_000, contingencyPct: DEFAULT_CONTINGENCY_PCT, caseCosts: 5_000 };

const SETTLEMENT_DISCLAIMER =
  "Illustrative estimate for general informational purposes only, not legal " +
  "advice; we are not a law firm and no attorney-client relationship is " +
  "created by using this tool. Actual fees and costs vary by case and " +
  "jurisdiction and are set by the signed attorney-client agreement (ABA " +
  "Model Rule 1.5(c)). The one-third contingency shown here is the share " +
  "AllLaw reports for the majority of personal injury cases, not a prediction " +
  "or recommendation for any specific agreement.";

interface FieldProps {
  id: string;
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  prefix?: string;
  suffix?: string;
  placeholder: string;
  error?: string;
}

function NumberField({ id, label, hint, value, onChange, prefix, suffix, placeholder, error }: FieldProps) {
  return (
    <div className="space-y-1">
      <Label htmlFor={id} className="text-base font-semibold text-slate-900">
        {label}
      </Label>
      <p id={`${id}-hint`} className="text-sm text-slate-600">{hint}</p>
      <div className="flex h-11 items-center rounded-md border border-slate-300 bg-white focus-within:border-teal-600 focus-within:ring-1 focus-within:ring-teal-600">
        {prefix && <span className="select-none pl-3 text-base text-slate-600">{prefix}</span>}
        <input
          id={id}
          type="text"
          inputMode="decimal"
          autoComplete="off"
          value={value}
          onFocus={(e) => e.currentTarget.select()}
          onChange={(e) => onChange(e.target.value)}
          placeholder={placeholder}
          className="h-full min-w-0 flex-1 rounded-md bg-transparent px-3 text-base tabular-nums text-slate-900 placeholder-slate-500 outline-none"
          aria-describedby={`${id}-hint`}
          {...missingProps(id, Boolean(error))}
        />
        {suffix && <span className="select-none pr-3 text-base text-slate-600">{suffix}</span>}
      </div>
      {error && <MissingChoice id={id}>{error}</MissingChoice>}
    </div>
  );
}

interface NetPanelProps {
  amounts: SettlementEstimatorInput;
  output: SettlementEstimatorOutput;
  example?: boolean;
  /** The example is still shown beside amounts the visitor has typed. */
  pending?: boolean;
}

function NetPanel({ amounts, output, example = false, pending = false }: NetPanelProps) {
  const { grossSettlement, contingencyPct, caseCosts } = amounts;
  const net = output.ok ? output.result.estimatedNetUSD : 0;
  const whose = !example ? "Your numbers" : pending ? "Example, not your numbers" : "Example";
  return (
    <>
      <p className="text-base text-slate-700">
        {`${whose}: ${formatCurrency(grossSettlement)} settlement, ${contingencyPct}% fee, ${formatCurrency(caseCosts)} in case costs`}
      </p>
      <p className="mt-3 text-base font-semibold text-slate-900">Estimated Client Net</p>
      <p className={`text-5xl font-bold tabular-nums lg:text-6xl ${pending ? "text-slate-600" : "text-teal-700"}`}>
        {formatCurrency(net)}
      </p>
      {output.ok ? (
        <p className="mt-1 text-base tabular-nums text-slate-700">
          {`Estimated net is approximately ${output.result.netPct.toFixed(1)}% of the gross settlement.`}
        </p>
      ) : (
        <p className="mt-1 text-base font-semibold text-amber-800" role="alert">
          {output.message}
        </p>
      )}
      <FeeSchedule
        caption="Estimated breakdown"
        rows={[
          { name: "Gross Settlement", amount: formatCurrency(grossSettlement) },
          { name: `Attorney Fee (${contingencyPct}%)`, amount: `− ${formatCurrency(grossSettlement * (contingencyPct / 100))}` },
          { name: "Case Costs", amount: `− ${formatCurrency(caseCosts)}` },
        ]}
        className="mt-4"
      />
    </>
  );
}

const FIELD_OF: Partial<Record<SettlementEstimatorError, "gross" | "pct" | "costs">> = {
  INVALID_GROSS: "gross",
  INVALID_CONTINGENCY_PCT: "pct",
  INVALID_CASE_COSTS: "costs",
};

export function SettlementEstimatorForm() {
  const uid = useId();
  const fieldIds = { gross: `${uid}-gross`, pct: `${uid}-pct`, costs: `${uid}-costs` };

  const [gross, setGross] = useKept("settlement|gross", "");
  const [pct, setPct] = useKept("settlement|pct", String(DEFAULT_CONTINGENCY_PCT));
  const [costs, setCosts] = useKept("settlement|costs", "0");
  const [output, setOutput] = useKept<SettlementEstimatorOutput | null>("settlement|output", null);
  const [touched, setTouched] = useState(false);
  const [changed, setChanged] = useKept("settlement|changed", false);
  const termsGate = useTermsGate();
  const fields = useRef<HTMLDivElement>(null);
  const resultRef = useRef<HTMLDivElement>(null);
  useEarlyInput(fields);

  // T03 guard: calculator_complete must NEVER fire on default/SSR render —
  // only after a REAL user-driven input change. `hasUserInteractedRef` is set
  // exclusively by the field onChange handlers below, never by effects or
  // the initial render.
  const hasUserInteractedRef = useRef(false);
  const lastCompleteAtRef = useRef(0);

  const markInteracted = useCallback(() => {
    if (hasUserInteractedRef.current) return;
    hasUserInteractedRef.current = true;
    trackEvent("calc_input_start", { calc_type: CALC_TYPE });
  }, []);

  const amounts = {
    grossSettlement: readTypedNumber(gross),
    contingencyPct: readTypedNumber(pct),
    caseCosts: readTypedNumber(costs, 0),
  };

  // A result never stays beside amounts it was not worked out from.
  function edit(set: (v: string) => void) {
    return (v: string) => {
      markInteracted();
      if (output) setChanged(true);
      setOutput(null);
      set(v);
    };
  }

  function runCalculate() {
    const result = estimateSettlementNet(amounts);
    setOutput(result);
    setChanged(false);
    const unread = result.ok ? undefined : FIELD_OF[result.error];
    if (unread) {
      document.getElementById(fieldIds[unread])?.focus();
      return;
    }
    revealAnswer(resultRef);

    if (result.ok) {
      const now = Date.now();
      if (shouldFireCalculatorComplete(hasUserInteractedRef.current, lastCompleteAtRef.current, now)) {
        lastCompleteAtRef.current = now;
        // SENSITIVE SITE (legalcostcalc): never include result_bucket or any
        // input-derived value — event name + calc_type + site only.
        trackEvent("calculator_complete", { calc_type: CALC_TYPE });
      }
    }
  }

  function handleCalculate() {
    setTouched(true);
    if (!gross.trim()) {
      document.getElementById(fieldIds.gross)?.focus();
      return;
    }
    if (termsGate.requireConsent()) runCalculate();
  }

  const failed = output && !output.ok ? output : null;
  const unread = failed ? FIELD_OF[failed.error] : undefined;
  const errorOf = (field: keyof typeof fieldIds) => (unread === field ? failed?.message : undefined);
  const typed = gross.trim() !== "" || pct !== String(DEFAULT_CONTINGENCY_PCT) || costs !== "0";

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:gap-x-10">
      {/* Ad-exclusion zone: fields, consent and button (docs/ad-exclusion-zones.md). */}
      <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1" data-ad-exclusion-zone="calculator-widget">
        <div ref={fields} className="max-w-note space-y-4">
          <NumberField
            id={fieldIds.gross}
            label="Gross Settlement Amount"
            hint="Total amount before any deductions"
            value={gross}
            onChange={edit(setGross)}
            prefix="$"
            placeholder="100,000"
            error={touched && !gross.trim() ? "Please enter a gross settlement amount." : errorOf("gross")}
          />
          <NumberField
            id={fieldIds.pct}
            label="Attorney Contingency Fee"
            hint="Commonly 33–40%; default is 33.33%"
            value={pct}
            onChange={edit(setPct)}
            suffix="%"
            placeholder="33.33"
            error={errorOf("pct")}
          />
          <NumberField
            id={fieldIds.costs}
            label="Total Case Costs"
            hint="Expenses advanced by attorney (medicals, experts, filing fees)"
            value={costs}
            onChange={edit(setCosts)}
            prefix="$"
            placeholder="0"
            error={errorOf("costs")}
          />
        </div>

        <TermsGateRow gate={termsGate} />
        <Button onClick={handleCalculate} className="h-11 w-full px-6 text-base hover:bg-teal-800 sm:w-auto">
          Estimate My Net
        </Button>
      </div>

      <div className="mt-6 lg:col-start-2 lg:row-start-1 lg:mt-0">
        <div ref={resultRef} className="scroll-mt-20" aria-live="polite" aria-label="Settlement estimate results">
          <div className="rounded-md bg-teal-50 p-3 sm:p-6">
            {output && !unread ? (
              <NetPanel amounts={amounts} output={output} />
            ) : changed ? (
              <p className="text-base text-slate-700">The amounts have changed. Press Estimate My Net for the new result.</p>
            ) : (
              <NetPanel amounts={EXAMPLE} output={estimateSettlementNet(EXAMPLE)} example pending={typed} />
            )}
          </div>
        </div>
        <div className="mt-4 rounded-md border border-amber-200 bg-amber-50 p-4">
          <p className="max-w-note text-sm text-amber-800">{SETTLEMENT_DISCLAIMER}</p>
        </div>
      </div>

      {output && !unread && (
        <div className="mt-8 space-y-4 lg:col-span-2">
          {output.ok && <ResultShare calcType={CALC_TYPE} />}
          {/* No verified date exists for the fee constant (lib/constants/figures.ts), so none is shown. */}
          <ResultDisclaimer
            sourceUrl={SETTLEMENT_CONTINGENCY_FIGURE.source}
            sourceLabel={SETTLEMENT_CONTINGENCY_FIGURE.sourceLabel}
          />
          {output.ok && <EmailMyResults calcType={CALC_TYPE} />}
        </div>
      )}

      <p className="mt-6 max-w-read text-sm text-slate-600 lg:col-span-2">
        The one-third (33.33%) default is the share a lawyer receives in the majority of
        personal injury cases, according to{" "}
        <a
          href="https://www.alllaw.com/articles/nolo/personal-injury/lawyers-fees.html"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("outbound_click", { link_domain: "www.alllaw.com", link_type: "citation" })}
          className={TEXT_LINK}
        >
          AllLaw: Lawyers&rsquo; Fees in Your Personal Injury Case
        </a>
        . The signed agreement states the percentage that applies:{" "}
        <a
          href="https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_5_fees/"
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("outbound_click", { link_domain: "www.americanbar.org", link_type: "citation" })}
          className={TEXT_LINK}
        >
          ABA Model Rule 1.5 (Fees)
        </a>
        .
      </p>
    </div>
  );
}
