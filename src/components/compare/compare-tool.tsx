"use client";

import { useState, useCallback, useRef, useEffect, type ReactNode } from "react";
import Link from "next/link";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { ComparisonForm, CompareMode, VISIT_FIELD } from "@/components/compare/comparison-form";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { FeeSchedule, type FeeScheduleRow } from "@/components/shared/fee-schedule";
import { PageHeader } from "@/components/shared/page-header";
import { CASE_WORDS, TIER_NAMES } from "@/lib/constants/case-words";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import { STATE_MAP } from "@/lib/constants/states";
import { VALID_COMPLEXITIES } from "@/lib/constants/costs";
import { CASE_EXPENSE_MATTERS, figureBasis } from "@/lib/constants/matter-basis";
import { LegalCostData } from "@/lib/types";
import { formatCurrency, lowerKeepAcronyms, percentDiff, proseState } from "@/lib/utils/format";
import { revealAnswer } from "@/lib/utils/reveal-answer";
import { useCompareCosts } from "@/lib/hooks/use-compare-costs";
import { useKept } from "@/lib/hooks/use-kept";
import { DIVORCE_COURT_FACTS } from "@/lib/next-steps";
import { PAGE_WIDTH, STANDALONE_LINK } from "@/lib/utils/styles";
import { AffiliateCTA } from "@/components/shared/affiliate-cta";
import { getActivePartners } from "@/lib/constants/affiliates";
import { isSafeUrl } from "@/lib/utils/sanitize";
import { useTermsGate, TermsGateRow } from "@/components/compliance/TermsGate";
import { trackEvent } from "@/lib/analytics";
import { calcBlocked } from "@/lib/visit-events";
import { shouldFireCalculatorComplete } from "@/lib/utils/calc-funnel";

// calc_type slug for this page's analytics events.
const CALC_TYPE = "compare";

export function CompareTool({ children }: { children?: ReactNode }) {
  const [mode, setMode] = useKept<CompareMode>("compare|mode", "states");
  const [state1, setState1] = useKept("compare|state-1", "");
  const [state2, setState2] = useKept("compare|state-2", "");
  const [category, setCategory] = useKept("compare|matter-1", "");
  const [category2, setCategory2] = useKept("compare|matter-2", "");
  const [pressed, setPressed] = useState(false);

  const {
    loading,
    error,
    stateResult,
    categoryResult,
    compareStates,
    compareCategories,
    reset,
  } = useCompareCosts();

  const termsGate = useTermsGate();

  // T03 guard: calculator_complete must NEVER fire on default/SSR render —
  // only after a REAL user-driven input change. Set exclusively by the field
  // change handlers passed to <ComparisonForm>, never by effects.
  const hasUserInteractedRef = useRef(false);
  const lastCompleteAtRef = useRef(0);
  const resultRef = useRef<HTMLDivElement>(null);
  const revealedRef = useRef(stateResult ?? categoryResult);

  const markInteracted = useCallback(() => {
    if (hasUserInteractedRef.current) return;
    hasUserInteractedRef.current = true;
    trackEvent("calc_input_start", { calc_type: CALC_TYPE });
  }, []);

  // Fire calculator_complete once a user-initiated comparison result renders.
  // This effect only reacts to result state that is exclusively set inside
  // compareStates/compareCategories (never on initial mount, since both start
  // null), and is further gated by hasUserInteractedRef.
  useEffect(() => {
    const result = stateResult ?? categoryResult;
    if (!result || result === revealedRef.current) return;
    revealedRef.current = result;
    revealAnswer(resultRef);
    const now = Date.now();
    if (!shouldFireCalculatorComplete(hasUserInteractedRef.current, lastCompleteAtRef.current, now)) return;
    lastCompleteAtRef.current = now;
    // SENSITIVE SITE (legalcostcalc): never include result_bucket or any
    // input-derived value — event name + calc_type + site only.
    trackEvent("calculator_complete", { calc_type: CALC_TYPE });
  }, [stateResult, categoryResult]);

  const handleCompareStates = useCallback(
    () => compareStates(state1, state2, category),
    [state1, state2, category, compareStates]
  );

  const handleCompareCategories = useCallback(
    () => compareCategories(state1, category, category2),
    [state1, category, category2, compareCategories]
  );

  const runCompare = mode === "states" ? handleCompareStates : handleCompareCategories;

  const missing =
    mode === "states"
      ? !state1
        ? "compare-state-1"
        : !state2 || state2 === state1
          ? "compare-state-2"
          : !category
            ? "compare-category"
            : null
      : !category
        ? "compare-category-1"
        : !category2 || category2 === category
          ? "compare-category-2"
          : !state1
            ? "compare-state"
            : null;

  const handleCompare = () => {
    setPressed(true);
    if (missing) {
      calcBlocked("missing", VISIT_FIELD[missing]!);
      document.getElementById(missing)?.focus();
      return;
    }
    if (!termsGate.requireConsent()) return;
    markInteracted();
    runCompare();
  };

  const handleModeChange = (newMode: CompareMode) => {
    setMode(newMode);
    setPressed(false);
    reset();
  };

  const handleState1Change = useCallback((v: string) => {
    markInteracted();
    setState1(v);
  }, [markInteracted, setState1]);

  const handleState2Change = useCallback((v: string) => {
    markInteracted();
    setState2(v);
  }, [markInteracted, setState2]);

  const handleCategoryChange = useCallback((v: string) => {
    markInteracted();
    setCategory(v);
  }, [markInteracted, setCategory]);

  const handleCategory2Change = useCallback((v: string) => {
    markInteracted();
    setCategory2(v);
  }, [markInteracted, setCategory2]);

  return (
    <div className="pb-16">
      <DisclaimerNote />
      <BreadcrumbSchema
        items={[
          { name: "Home", href: "/" },
          { name: "Compare Costs", href: "/compare" },
        ]}
      />
      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={[
            { name: "Home", href: "/" },
            { name: "Compare Costs", href: "/compare" },
          ]}
          title="Compare Legal Costs"
          lead="Compare legal costs between states or across different legal categories."
        />

        <ComparisonForm
          mode={mode}
          onModeChange={handleModeChange}
          state1={state1}
          onState1Change={handleState1Change}
          state2={state2}
          onState2Change={handleState2Change}
          category={category}
          onCategoryChange={handleCategoryChange}
          category2={category2}
          onCategory2Change={handleCategory2Change}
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
          {stateResult && stateResult.states.length === 2 && (
            <ComparisonResult
              title={`${CATEGORY_MAP.get(stateResult.category)?.displayName} ${figureBasis(stateResult.category).heading} Comparison`}
              choice={`${matterName(stateResult.category)} in ${stateResult.states.map((s) => proseState(s.stateName)).join(" and ")}`}
              words={CASE_WORDS[stateResult.category]}
              against={(b, a) => `in ${proseState(b)} than in ${proseState(a)}`}
              sides={stateResult.states.map((s) => ({
                key: s.stateCode,
                label: s.stateName,
                costs: s.costs,
                stateSlug: STATE_MAP.get(s.stateCode)?.slug,
                category: stateResult.category,
              }))}
            />
          )}
          {stateResult?.category === "divorce" && (
            <Link href={DIVORCE_COURT_FACTS.href} className={`mt-4 ${STANDALONE_LINK}`}>
              {DIVORCE_COURT_FACTS.title}
            </Link>
          )}
          {categoryResult && categoryResult.categories.length === 2 && (
            <ComparisonResult
              title={`Cost Comparison in ${proseState(categoryResult.stateName)}`}
              choice={`${categoryResult.categories.map((c) => matterName(c.category)).join(" and ")} in ${proseState(categoryResult.stateName)}`}
              against={(b, a) => `for ${lowerKeepAcronyms(b)} than for ${lowerKeepAcronyms(a)}`}
              sides={categoryResult.categories.map((c) => ({
                key: c.category,
                label: `${c.categoryName}${figureBasis(c.category).tag}`,
                costs: c.costs,
                stateSlug: STATE_MAP.get(categoryResult.state)?.slug,
                category: c.category,
              }))}
            />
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

const matterName = (slug: string) => lowerKeepAcronyms(CATEGORY_MAP.get(slug)?.displayName ?? slug);

/** The second side against the first, in words: a signed amount did not say which side costs more. */
function differenceSentence(cost1: number, cost2: number, name1: string, name2: string): string {
  if (cost1 === cost2) return "Same median estimate.";
  const word = cost2 > cost1 ? "more" : "less";
  const percent = Math.abs(percentDiff(cost2, cost1));
  const subject = proseState(name2);
  return `${subject.charAt(0).toUpperCase()}${subject.slice(1)} costs ${formatCurrency(Math.abs(cost2 - cost1))} ${word} than ${proseState(name1)} (${percent === 0 ? "less than 1%" : `${percent}% ${word}`}).`;
}

interface Side {
  key: string;
  label: string;
  costs: LegalCostData[];
  stateSlug?: string;
  category: string;
}

function sideRow(side: Side, cost: LegalCostData | undefined): FeeScheduleRow {
  const href = side.stateSlug && `/${side.stateSlug}/${side.category}-cost`;
  if (!cost) return { name: side.label, href, detail: "No data available" };
  const { costRange, hourlyRate, contingencyFee } = cost;
  return {
    name: side.label,
    href,
    amount: formatCurrency(costRange.median),
    detail: [
      `Range ${formatCurrency(costRange.low)} to ${formatCurrency(costRange.high)}.`,
      hourlyRate.median > 0 && `${formatCurrency(hourlyRate.median)}/hr median rate.`,
      CASE_EXPENSE_MATTERS.has(side.category) && "Case expenses only.",
      CASE_EXPENSE_MATTERS.has(side.category) &&
        contingencyFee &&
        `The attorney's fee is separate: ${contingencyFee.low}%–${contingencyFee.high}% of any recovery.`,
    ]
      .filter(Boolean)
      .join(" "),
  };
}

interface ComparisonResultProps {
  title: string;
  choice: string;
  sides: Side[];
  against: (second: string, first: string) => string;
  /** The matter's own words for the three cases; none when two matters are compared. */
  words?: (typeof CASE_WORDS)[string];
}

function ComparisonResult({ title, choice, sides, against, words }: ComparisonResultProps) {
  const [first, second] = sides as [Side, Side];
  const costAt = (side: Side, tier: string) => side.costs.find((c) => c.complexity === tier);
  const medians = (tier: string) => [first, second].map((side) => costAt(side, tier)?.costRange.median ?? 0) as [number, number];
  const comparable = figureBasis(first.category).covers === figureBasis(second.category).covers;
  const [a, b] = medians("moderate");
  const known = comparable && a > 0 && b > 0;

  return (
    <section data-visit-section="answer" data-visit-answer={CALC_TYPE} className="mt-8 rounded-md bg-teal-50 p-3 sm:p-6">
      <h2 className="sr-only">{title}</h2>
      <p className="text-base text-slate-700">{`Your choice: ${choice}`}</p>
      {known && a !== b && (
        <>
          <p className="mt-3 text-base font-semibold text-slate-900">Difference between the two medians, moderate case</p>
          <p className="text-5xl font-bold tabular-nums text-teal-700 lg:text-6xl">{formatCurrency(Math.abs(b - a))}</p>
          <p className="mt-1 text-base text-slate-700">{`${b > a ? "more" : "less"} ${against(second.label, first.label)}`}</p>
        </>
      )}
      {!comparable && (
        <p className="mt-3 max-w-note text-base text-slate-700">
          No difference is shown because the two figures do not cover the same thing.
        </p>
      )}
      <div className="mt-6 grid gap-x-10 gap-y-8 lg:grid-cols-3">
        {VALID_COMPLEXITIES.filter((tier) => sides.some((side) => costAt(side, tier))).map((tier) => {
          const [low, high] = medians(tier);
          return (
            <div key={tier}>
              <h3 className="flex items-baseline justify-between gap-3 text-base font-semibold text-slate-900 lg:min-h-12">
                {words?.[tier].title ?? TIER_NAMES[tier]}{" "}
                {words && <span className="shrink-0 text-sm font-normal text-slate-600">{TIER_NAMES[tier]}</span>}
              </h3>
              <FeeSchedule
                caption={`${title}, ${TIER_NAMES[tier].toLowerCase()} case, median`}
                rows={sides.map((side) => sideRow(side, costAt(side, tier)))}
                className="mt-1"
              />
              {comparable && low > 0 && high > 0 && (
                <p className="mt-1 text-sm text-slate-900">{differenceSentence(low, high, first.label, second.label)}</p>
              )}
            </div>
          );
        })}
      </div>
    </section>
  );
}
