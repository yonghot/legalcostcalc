"use client";

import { useState, useId, useRef, useCallback, type ReactNode } from "react";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import {
  estimateSettlementNet,
  netAfterCostsFirst,
  readTypedNumber,
  type SettlementEstimatorError,
  type SettlementEstimatorInput,
  type SettlementEstimatorOutput,
} from "@/lib/utils/settlement-estimator";
import { useEarlyInput } from "@/lib/hooks/use-early-input";
import { useKept } from "@/lib/hooks/use-kept";
import { formatCurrency } from "@/lib/utils/format";
import { focusBox } from "@/lib/utils/focus-box";
import { revealAnswer } from "@/lib/utils/reveal-answer";
import { TEXT_LINK } from "@/lib/utils/styles";
import { useTermsGate, TermsGateRow } from "@/components/compliance/TermsGate";
import { ResultDisclaimer } from "@/components/compliance/ResultDisclaimer";
import { trackEvent } from "@/lib/analytics";
import { calcBlocked } from "@/lib/visit-events";
import { shouldFireCalculatorComplete } from "@/lib/utils/calc-funnel";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { MissingChoice, missingProps } from "@/components/shared/missing-choice";
import { ResultShare } from "@/components/shared/result-share";
import { EmailMyResults } from "@/components/shared/email-my-results";

// calc_type slug for this calculator's analytics events.
const CALC_TYPE = "settlement_estimator";

// The share in the example is a round number picked for the arithmetic, not a usual one.
const EXAMPLE: SettlementEstimatorInput = { grossSettlement: 100_000, contingencyPct: 30, caseCosts: 5_000 };

const ABA_RULE = {
  url: "https://www.americanbar.org/groups/professional_responsibility/publications/model_rules_of_professional_conduct/rule_1_5_fees/",
  label: "ABA Model Rule 1.5 (Fees)",
};

/** A state's limit on the lawyer's share, as the official-facts data words it. */
export interface FeeLimit {
  id: string;
  state?: string;
  label: string;
  summary: string;
  sources: readonly { label: string; url: string }[];
}

// Read 2026-12-27.
const MEDICARE = {
  url: "https://www.cms.gov/medicare/coordination-of-benefits-and-recovery/beneficiary-services/medicares-recovery-process/downloads/conditional-payment-letters-and-notices-beneficiary.pdf",
  label: "Centers for Medicare and Medicaid Services",
};
const FEDERAL_FEE_CAP = { url: "https://uscode.house.gov/us/usc/t28/s2678/", label: "28 U.S.C. 2678" };

const sourceLink = ({ url, label }: { url: string; label: string }) => (
  <a key={url} href={url} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
    {label}
  </a>
);

const SETTLEMENT_DISCLAIMER =
  "Illustrative estimate for general informational purposes only, not legal " +
  "advice; we are not a law firm and no attorney-client relationship is " +
  "created by using this tool. Actual fees and costs vary by case and " +
  "jurisdiction and are set by the signed attorney-client agreement (ABA " +
  "Model Rule 1.5(c)).";

interface FieldProps {
  id: string;
  name: string;
  label: string;
  hint: string;
  value: string;
  onChange: (v: string) => void;
  prefix?: string;
  suffix?: string;
  placeholder: string;
  error?: string;
  children?: ReactNode;
}

function NumberField({ id, name, label, hint, value, onChange, prefix, suffix, placeholder, error, children }: FieldProps) {
  return (
    <div data-visit-field={name} className="space-y-1">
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
      {children}
    </div>
  );
}

interface NetPanelProps {
  amounts: SettlementEstimatorInput;
  output: SettlementEstimatorOutput;
  example?: boolean;
  /** The example is still shown beside amounts the visitor has typed. */
  pending?: boolean;
  /** The page is for a state whose medical malpractice share is taken after costs. */
  afterCostsState?: boolean;
}

function NetPanel({ amounts, output, example = false, pending = false, afterCostsState = false }: NetPanelProps) {
  const { grossSettlement, contingencyPct, caseCosts, medicalBills = 0 } = amounts;
  const net = output.ok ? output.result.estimatedNetUSD : 0;
  const later = netAfterCostsFirst(amounts);
  const whose = !example ? "Your numbers" : pending ? "Example, not your numbers" : "Example";
  const billsText = medicalBills > 0 ? `, ${formatCurrency(medicalBills)} in medical bills or liens` : "";
  return (
    <>
      <p className="text-base text-slate-700">
        {`${whose}: ${formatCurrency(grossSettlement)} settlement, ${contingencyPct}% fee, ${formatCurrency(caseCosts)} in case costs${billsText}`}
      </p>
      {example && <p className="mt-1 text-sm text-slate-700">{`${contingencyPct}% is only an example, not a usual share.`}</p>}
      <p className="mt-3 text-base font-semibold text-slate-900">
        {medicalBills > 0 ? "Amount left for the client" : "Amount left before medical bills and liens"}
      </p>
      <p
        data-visit-answer={CALC_TYPE}
        className={`text-5xl font-bold tabular-nums lg:text-6xl ${pending ? "text-slate-600" : "text-teal-700"}`}
      >
        {formatCurrency(net)}
      </p>
      {output.ok ? (
        <p className="mt-1 text-base tabular-nums text-slate-700">
          {`About ${output.result.netPct.toFixed(1)}% of the gross settlement.`}
        </p>
      ) : (
        <p className="mt-1 text-base font-semibold text-amber-800" role="alert">
          {output.message}
        </p>
      )}
      <p className="mt-2 max-w-note text-sm text-slate-700">
        {medicalBills > 0 ? "" : "Medical bills or liens paid out of the settlement are not subtracted unless you enter them. "}
        If Medicare paid for care for this injury, it has to be repaid out of the settlement, with interest if its demand is not
        paid within 60 days ({sourceLink(MEDICARE)}). Other payers may claim repayment too.
      </p>
      <FeeSchedule
        caption="What comes out of the settlement"
        rows={[
          { name: "Gross Settlement", amount: formatCurrency(grossSettlement) },
          { name: `Attorney Fee (${contingencyPct}%)`, amount: `− ${formatCurrency(grossSettlement * (contingencyPct / 100))}` },
          { name: "Case Costs", amount: `− ${formatCurrency(caseCosts)}` },
          ...(medicalBills > 0 ? [{ name: "Medical Bills or Liens", amount: `− ${formatCurrency(medicalBills)}` }] : []),
        ]}
        className="mt-4"
      />
      <p className="mt-2 max-w-note text-sm text-slate-700">
        The fee here is taken on the full settlement, before costs. Some agreements take it after costs, and some laws require
        that.
        {afterCostsState && " In California and New York medical malpractice cases the percentage is taken on what is left after case costs."}
        {later && ` Taken after costs, the fee is ${formatCurrency(later.feeUSD)} and ${formatCurrency(later.netUSD)} is left.`}
      </p>
      {!example && output.ok && (
        <>
          <h2 className="mt-5 text-base font-semibold text-slate-900">What changes this amount</h2>
          <p className="mt-1 text-base tabular-nums text-slate-700">
            {`Each point more or less in the fee changes it by ${formatCurrency(grossSettlement / 100)}.`}
          </p>
          {net >= 1000 && (
            <p className="mt-1 text-base text-slate-700">Each $1,000 more in costs or medical bills lowers it by $1,000.</p>
          )}
        </>
      )}
    </>
  );
}

const FIELD_OF: Partial<Record<SettlementEstimatorError, "gross" | "pct" | "costs" | "bills">> = {
  INVALID_GROSS: "gross",
  INVALID_CONTINGENCY_PCT: "pct",
  INVALID_CASE_COSTS: "costs",
  INVALID_MEDICAL_BILLS: "bills",
};

const VISIT_FIELD = { gross: "settlement", pct: "fee_percent", costs: "case_costs", bills: "medical_bills" } as const;

/** `children` explain the arithmetic: they stand between the result and the notices. */
export function SettlementEstimatorForm({ children, limits = [] }: { children?: ReactNode; limits?: readonly FeeLimit[] }) {
  const uid = useId();
  const fieldIds = { gross: `${uid}-gross`, pct: `${uid}-pct`, costs: `${uid}-costs`, bills: `${uid}-bills` };

  const [gross, setGross] = useKept("settlement|gross", "");
  const [pct, setPct] = useKept("settlement|pct", "");
  const [costs, setCosts] = useKept("settlement|costs", "0");
  const [bills, setBills] = useKept("settlement|bills", "0");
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
    medicalBills: readTypedNumber(bills, 0),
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
      calcBlocked("invalid", VISIT_FIELD[unread]);
      focusBox(fieldIds[unread]);
      return;
    }
    revealAnswer(resultRef);

    const now = Date.now();
    if (shouldFireCalculatorComplete(hasUserInteractedRef.current, lastCompleteAtRef.current, now)) {
      lastCompleteAtRef.current = now;
      // SENSITIVE SITE (legalcostcalc): never include result_bucket or any
      // input-derived value — event name + calc_type + site only.
      trackEvent("calculator_complete", { calc_type: CALC_TYPE });
    }
  }

  function handleCalculate() {
    setTouched(true);
    const empty = !gross.trim() ? "gross" : !pct.trim() ? "pct" : null;
    if (empty) {
      calcBlocked("missing", VISIT_FIELD[empty]);
      focusBox(fieldIds[empty]);
      return;
    }
    if (!termsGate.requireConsent()) return;
    markInteracted();
    runCalculate();
  }

  const failed = output && !output.ok ? output : null;
  const unread = failed ? FIELD_OF[failed.error] : undefined;
  const errorOf = (field: keyof typeof fieldIds) => (unread === field ? failed?.message : undefined);
  const typed = gross.trim() !== "" || pct !== "" || costs !== "0" || bills !== "0";
  const afterCostsState = limits.some((limit) => limit.state === "CA" || limit.state === "NY");

  return (
    <div
      className="lg:grid lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:gap-x-10"
      data-visit-calc="settlement_estimator"
      data-visit-section="calculator"
    >
      {/* First in the page: a phone shows the figures before the boxes. */}
      <div className="lg:col-start-2 lg:row-start-1">
        <div ref={resultRef} className="scroll-mt-20" aria-live="polite" aria-label="Settlement results">
          <div data-visit-section="answer" className="rounded-md bg-teal-50 p-3 sm:p-6">
            {output && !unread ? (
              <NetPanel amounts={amounts} output={output} afterCostsState={afterCostsState} />
            ) : changed ? (
              <p className="text-base text-slate-700">The amounts have changed. Press Show what is left for the new result.</p>
            ) : (
              <NetPanel
                amounts={EXAMPLE}
                output={estimateSettlementNet(EXAMPLE)}
                example
                pending={typed}
                afterCostsState={afterCostsState}
              />
            )}
          </div>
        </div>
      </div>

      {/* Ad-exclusion zone: fields, consent and button (docs/ad-exclusion-zones.md). */}
      <div
        className="mt-6 min-w-0 space-y-4 lg:col-start-1 lg:row-start-1 lg:mt-0"
        data-ad-exclusion-zone="calculator-widget"
      >
        <div ref={fields} className="max-w-note space-y-4">
          <NumberField
            id={fieldIds.gross}
            name={VISIT_FIELD.gross}
            label="Gross Settlement Amount"
            hint="Total amount before anything is taken out"
            value={gross}
            onChange={edit(setGross)}
            prefix="$"
            placeholder="100,000"
            error={touched && !gross.trim() ? "Please enter a gross settlement amount." : errorOf("gross")}
          />
          <NumberField
            id={fieldIds.pct}
            name={VISIT_FIELD.pct}
            label="Attorney Contingency Fee"
            hint="The percentage is in the fee agreement."
            value={pct}
            onChange={edit(setPct)}
            suffix="%"
            placeholder=""
            error={touched && !pct.trim() ? "Enter the percentage from the fee agreement." : errorOf("pct")}
          >
            <p className="text-sm text-slate-600">
              Some claims are capped by law or need court approval, whatever the agreement says. On a claim against the federal
              government, the lawyer&apos;s fee is capped at 20% if the claim is settled with the agency and 25% after a lawsuit (
              {sourceLink(FEDERAL_FEE_CAP)}).
            </p>
            {limits.map((limit) => (
              <p key={limit.id} className="text-sm text-slate-600 [overflow-wrap:anywhere]">
                {limit.label}: {limit.summary}{" "}
                {limit.sources[0] && (
                  <a href={limit.sources[0].url} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                    {limit.sources[0].label}
                  </a>
                )}
              </p>
            ))}
          </NumberField>
          <NumberField
            id={fieldIds.costs}
            name={VISIT_FIELD.costs}
            label="Total Case Costs"
            hint="Expenses advanced by the attorney (medical records, experts, filing fees)"
            value={costs}
            onChange={edit(setCosts)}
            prefix="$"
            placeholder="0"
            error={errorOf("costs")}
          />
          <NumberField
            id={fieldIds.bills}
            name={VISIT_FIELD.bills}
            label="Medical Bills or Liens to Be Repaid"
            hint="Only amounts to be paid out of this settlement. Leave 0 if none or not known."
            value={bills}
            onChange={edit(setBills)}
            prefix="$"
            placeholder="0"
            error={errorOf("bills")}
          />
        </div>

        <TermsGateRow gate={termsGate} />
        <Button onClick={handleCalculate} className="h-11 w-full px-6 text-base hover:bg-teal-800 sm:w-auto">
          Show what is left
        </Button>
      </div>

      {output?.ok && (
        <div className="mt-6 space-y-4 lg:col-span-2">
          <ResultShare calcType={CALC_TYPE} />
          <EmailMyResults calcType={CALC_TYPE} />
        </div>
      )}

      <div className="lg:col-span-2">{children}</div>

      <p className="mt-4 max-w-read text-sm text-slate-600 lg:col-span-2">
        The signed agreement states the percentage, and whether case expenses come out before or after it:{" "}
        <a
          href={ABA_RULE.url}
          target="_blank"
          rel="noopener noreferrer"
          onClick={() => trackEvent("outbound_click", { link_domain: "www.americanbar.org", link_type: "citation" })}
          className={TEXT_LINK}
        >
          {ABA_RULE.label}
        </a>
        .
      </p>

      <div className="mt-8 max-w-read space-y-3 text-sm text-slate-600 lg:col-span-2">
        <p>{SETTLEMENT_DISCLAIMER}</p>
        {output && !unread && <ResultDisclaimer quiet sourceUrl={ABA_RULE.url} sourceLabel={ABA_RULE.label} />}
      </div>
    </div>
  );
}
