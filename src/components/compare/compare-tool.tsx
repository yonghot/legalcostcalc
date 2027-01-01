"use client";

import { useState, useCallback, useRef, type ReactNode } from "react";
import Link from "next/link";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { ComparisonForm, VISIT_FIELD } from "@/components/compare/comparison-form";
import { CompareResult } from "@/components/compare/compare-result";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { PageHeader } from "@/components/shared/page-header";
import { AffiliateCTA } from "@/components/shared/affiliate-cta";
import { useTermsGate, TermsGateRow } from "@/components/compliance/TermsGate";
import { buildAnswer, entryProblem, type Answer, type Entries } from "@/lib/calculator-answer";
import { getActivePartners } from "@/lib/constants/affiliates";
import { useKept } from "@/lib/hooks/use-kept";
import { useRequestTracker } from "@/lib/hooks/use-request-tracker";
import { DIVORCE_COURT_FACTS } from "@/lib/next-steps";
import type { ApiResponse } from "@/lib/types";
import type { CostPair } from "@/lib/types/cost-pair";
import { focusBox } from "@/lib/utils/focus-box";
import { revealAnswer } from "@/lib/utils/reveal-answer";
import { isSafeUrl } from "@/lib/utils/sanitize";
import { PAGE_WIDTH, STANDALONE_LINK } from "@/lib/utils/styles";
import { trackEvent } from "@/lib/analytics";
import { calcBlocked } from "@/lib/visit-events";
import { shouldFireCalculatorComplete } from "@/lib/utils/calc-funnel";

// calc_type slug for this page's analytics events.
const CALC_TYPE = "compare";
const FAILED = "Could not load the figures for these states. Please try again.";

const CRUMBS = [
  { name: "Home", href: "/" },
  { name: "Compare Costs", href: "/compare" },
];

export function CompareTool({ children }: { children?: ReactNode }) {
  const [state1, setState1] = useKept("compare|state-1", "");
  const [state2, setState2] = useKept("compare|state-2", "");
  const [category, setCategory] = useKept("compare|matter-1", "");
  const [hours, setHours] = useKept("compare|hours", "");
  const [filing, setFiling] = useKept("compare|filing", "");
  const [pairs, setPairs] = useKept<CostPair[] | null>("compare|pairs", null);
  const [pressed, setPressed] = useState(false);
  const { loading, error, execute } = useRequestTracker();
  const termsGate = useTermsGate();
  const hasUserInteractedRef = useRef(false);
  const lastCompleteAtRef = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);

  const markInteracted = useCallback(() => {
    if (hasUserInteractedRef.current) return;
    hasUserInteractedRef.current = true;
    trackEvent("calc_input_start", { calc_type: CALC_TYPE });
  }, []);

  const edit = (set: (value: string) => void) => (value: string) => {
    markInteracted();
    set(value);
  };

  const entries: Entries = { mode: "hours", hours, rate: null, quote: "", filing };
  const missing = !state1 ? "compare-state-1" : !state2 || state2 === state1 ? "compare-state-2" : !category ? "compare-category" : null;
  // Only the figures of what is selected now are shown.
  const [first, second] =
    pairs && pairs[0]?.category === category && pairs[0].stateCode === state1 && pairs[1]?.stateCode === state2 ? pairs : [];
  const a = first && buildAnswer(first, entries);
  const b = second && buildAnswer(second, entries);
  const sides: [Answer, Answer] | null = a && b ? [a, b] : null;

  const countComplete = useCallback(() => {
    const now = Date.now();
    if (!shouldFireCalculatorComplete(hasUserInteractedRef.current, lastCompleteAtRef.current, now)) return;
    lastCompleteAtRef.current = now;
    // Sensitive site: the event carries its name, calc_type and site, never an input-derived value.
    trackEvent("calculator_complete", { calc_type: CALC_TYPE });
  }, []);

  async function handleCompare() {
    setPressed(true);
    if (missing) {
      calcBlocked("missing", VISIT_FIELD[missing]!);
      focusBox(missing);
      return;
    }
    const wrong = entryProblem(entries);
    if (wrong) {
      calcBlocked(wrong.reason, "hours");
      focusBox("hours");
      return;
    }
    if (!termsGate.requireConsent()) return;
    markInteracted();
    const outcome = await execute(
      async () => {
        const response = await fetch(`/api/costs/compare?${new URLSearchParams({ states: `${state1},${state2}`, category })}`);
        const { data } = (await response.json()) as ApiResponse<CostPair[]>;
        if (!data) throw new Error(FAILED);
        return data;
      },
      { errorMessage: FAILED },
    );
    if (!outcome.data) return;
    setPairs(outcome.data);
    revealAnswer(resultRef);
    countComplete();
  }

  return (
    <div className="pb-16">
      <DisclaimerNote />
      <BreadcrumbSchema items={CRUMBS} />
      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={CRUMBS}
          title="Compare Legal Costs"
          lead="Pick two states and a legal matter, then enter the hours. Each total is the state's average lawyer rate times those hours, plus the filing fee where it is one amount."
        />

        <ComparisonForm
          state1={state1}
          onState1Change={edit(setState1)}
          state2={state2}
          onState2Change={edit(setState2)}
          category={category}
          onCategoryChange={edit(setCategory)}
          hours={hours}
          onHoursChange={edit(setHours)}
          problem={pressed ? entryProblem(entries) : null}
          fees={(first?.fees.length ?? 0) > 1 ? first!.fees : (second?.fees ?? [])}
          filing={filing}
          onFiling={edit(setFiling)}
          onCompare={handleCompare}
          missing={pressed ? missing : null}
          consent={<TermsGateRow gate={termsGate} />}
          loading={loading}
        />

        {error && (
          <p className="mt-4 text-sm font-medium text-red-700" role="alert">
            {error}
          </p>
        )}

        <div ref={resultRef} className="scroll-mt-20" aria-live="polite" aria-label="Comparison results">
          {sides && <CompareResult sides={sides} />}
          {sides && category === "divorce" && (
            <Link href={DIVORCE_COURT_FACTS.href} className={`mt-4 ${STANDALONE_LINK}`}>
              {DIVORCE_COURT_FACTS.title}
            </Link>
          )}
        </div>

        {getActivePartners(category || undefined, isSafeUrl).length > 0 && (
          <div className="mt-8">
            <AffiliateCTA categorySlug={category || undefined} />
          </div>
        )}

        {children}
      </div>
    </div>
  );
}
