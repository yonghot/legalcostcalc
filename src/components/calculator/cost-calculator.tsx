"use client";

import { useState, useRef, useCallback } from "react";
import {
  Select,
  SelectContent,
  SelectItem,
  SelectTrigger,
  SelectValue,
} from "@/components/ui/select";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { MissingChoice, missingProps } from "@/components/shared/missing-choice";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES, STATE_MAP } from "@/lib/constants/states";
import { VALID_COMPLEXITIES } from "@/lib/constants/costs";
import { figureBasis } from "@/lib/constants/matter-basis";
import { CostResult } from "./cost-result";
import { CaseChooser } from "./case-chooser";
import { useCalculateCost } from "@/lib/hooks/use-calculate-cost";
import { useKept } from "@/lib/hooks/use-kept";
import { useTermsGate, TermsGateRow } from "@/components/compliance/TermsGate";
import { trackEvent } from "@/lib/analytics";
import { calcBlocked } from "@/lib/visit-events";
import { shouldFireCalculatorComplete } from "@/lib/utils/calc-funnel";
import { useCalculatorPersistence } from "@/lib/hooks/use-calculator-persistence";
import { ContinueBanner } from "@/components/shared/continue-banner";
import { caseCaption, collectingSentence, isOtherChoice } from "@/lib/case-caption";
import { formatCurrency } from "@/lib/utils/format";
import { revealAnswer } from "@/lib/utils/reveal-answer";
import { BUTTON_TEXT } from "@/lib/utils/styles";
import type { FeaturedPartner } from "@/lib/monetization";
import type { Complexity, LegalCostData } from "@/lib/types";

interface CostCalculatorProps {
  initialCategory?: string;
  initialState?: string;
  /** The moderate row the server page already has. null: no data for the pair. Left out: no panel before a press. */
  example?: LegalCostData | null;
  /** The two lists come first even though matter and state are filled in (home). */
  askPlace?: boolean;
  /**
   * True on embed/iframe surfaces (/embed/[state]/[slug]) — threads through
   * CostResult to ResultMonetization so no ads/CTA/partner content ever
   * renders inside a third-party iframe. Defaults to false everywhere else.
   */
  monetizationDisabled?: boolean;
  /** Parsed on the server by the page; threads to the partner table below the result. */
  featuredPartners?: FeaturedPartner[];
}

interface Choice {
  category: string;
  stateCode: string;
  complexity: Complexity;
}

// Only these selector values are ever saved (sensitive site): never free text or amounts.
type PersistedCostCalculatorFields = {
  category: string;
  stateCode: string;
  complexity: string;
};
const PERSISTENCE_ALLOWED_FIELDS: readonly (keyof PersistedCostCalculatorFields)[] = [
  "category",
  "stateCode",
  "complexity",
];

const CATEGORY_LABELS: Record<string, string> = Object.fromEntries(
  CATEGORIES.map((c) => [c.slug, c.displayName]),
);
const STATE_LABELS: Record<string, string> = Object.fromEntries(STATES.map((s) => [s.code, s.name]));

const isComplexity = (value: string): value is Complexity => (VALID_COMPLEXITIES as readonly string[]).includes(value);

export function CostCalculator({
  initialCategory,
  initialState,
  example,
  askPlace,
  monetizationDisabled,
  featuredPartners,
}: CostCalculatorProps) {
  const keepAs = ["cost", askPlace && "home", initialCategory, initialState].join("|");
  const [category, setCategory] = useKept(`${keepAs}|category`, initialCategory || "");
  const [stateCode, setStateCode] = useKept(`${keepAs}|state`, initialState || "");
  const [complexity, setComplexity] = useKept<Complexity>(`${keepAs}|complexity`, "moderate");
  const [pressed, setPressed] = useState(false);
  const [changing, setChanging] = useState(false);
  const placeFirst = Boolean(askPlace || !initialCategory || !initialState);
  const missing = !category ? "category" : !stateCode ? "state" : null;
  const asked = pressed ? missing : null;

  const { loading, error, answer, calculate } = useCalculateCost(keepAs);
  const [cameBack] = useState(() => answer !== null);
  const resultRef = useRef<HTMLDivElement>(null);
  const termsGate = useTermsGate();
  // True once a press has passed the consent box: from then on a changed choice calculates by itself.
  const armedRef = useRef(cameBack);

  const persistence = useCalculatorPersistence<PersistedCostCalculatorFields>({
    calcType: "cost_calculator",
    allowedFields: PERSISTENCE_ALLOWED_FIELDS,
  });

  // calculator_complete never fires before the visitor has touched a control.
  const hasUserInteractedRef = useRef(false);
  const lastCompleteAtRef = useRef<Record<string, number>>({});

  const markInteracted = useCallback(() => {
    if (hasUserInteractedRef.current) return;
    hasUserInteractedRef.current = true;
    trackEvent("calc_input_start", { calc_type: category || "unset" });
  }, [category]);

  const runCalculate = useCallback(
    async (choice: Choice, show: boolean) => {
      const outcome = await calculate({ category: choice.category, state: choice.stateCode, complexity: choice.complexity });
      if (show && !outcome.stale && !outcome.failed) {
        revealAnswer(resultRef);
        if (!outcome.hasResults) calcBlocked("unmatched", "state");
      }
      if (outcome.hasResults) {
        const effCategory = choice.category;
        const now = Date.now();
        if (shouldFireCalculatorComplete(hasUserInteractedRef.current, lastCompleteAtRef.current[effCategory], now)) {
          lastCompleteAtRef.current[effCategory] = now;
          // Sensitive site: the event carries its name, calc_type and site, never an input-derived value.
          trackEvent("calculator_complete", { calc_type: effCategory });
        }

        persistence.save({ category: choice.category, stateCode: choice.stateCode, complexity: choice.complexity });
        persistence.recordRecent(effCategory);
      }
    },
    [calculate, persistence],
  );

  const handleCalculate = useCallback(async () => {
    setPressed(true);
    if (missing) {
      calcBlocked("missing", missing === "category" ? "matter" : "state");
      document.getElementById(missing)?.focus();
      return;
    }
    if (!termsGate.requireConsent()) return;
    armedRef.current = true;
    markInteracted();
    await runCalculate({ category, stateCode, complexity }, true);
  }, [missing, termsGate, markInteracted, runCalculate, category, stateCode, complexity]);

  const apply = useCallback(
    (next: Partial<Choice>) => {
      if (next.category !== undefined) setCategory(next.category);
      if (next.stateCode !== undefined) setStateCode(next.stateCode);
      if (next.complexity !== undefined) setComplexity(next.complexity);
      const choice = { category, stateCode, complexity, ...next };
      if (armedRef.current && termsGate.agreed && choice.category && choice.stateCode) void runCalculate(choice, false);
    },
    [category, stateCode, complexity, termsGate.agreed, runCalculate, setCategory, setStateCode, setComplexity],
  );

  const choose = useCallback(
    (next: Partial<Choice>) => {
      markInteracted();
      apply(next);
    },
    [markInteracted, apply],
  );

  const handleApplySavedState = useCallback(() => {
    persistence.restore((fields) => {
      apply({
        ...(fields.category !== undefined && { category: fields.category }),
        ...(fields.stateCode !== undefined && { stateCode: fields.stateCode }),
        ...(fields.complexity !== undefined && isComplexity(fields.complexity) && { complexity: fields.complexity }),
      });
    }, persistence.savedState?.fields.category);
  }, [persistence, apply]);

  // What the panel shows comes from the row or the request, never from what is selected now.
  const rows = answer ? answer.rows : example ? [example] : [];
  const row = rows[0];
  const isExample = !answer;
  const pending = isExample && row !== undefined && isOtherChoice(row, { category, stateCode, complexity });
  const collecting = answer
    ? answer.rows.length === 0 && collectingSentence(answer.category, answer.state)
    : example === null && initialCategory && initialState && collectingSentence(initialCategory, initialState);
  const ofThisPage = !placeFirst && row?.category === initialCategory && row?.stateCode === initialState;
  const namePlace = Boolean(row) && (pending || !ofThisPage);
  // Never a link with the chosen matter or state in it (sensitive site).
  const causesHref = monetizationDisabled
    ? undefined
    : ofThisPage && example?.commonFees.length
      ? "#cost-factors"
      : "/how-legal-fees-work";
  const timingHref = causesHref?.startsWith("#") && row?.category === "bankruptcy" ? "#when-costs-come-up" : undefined;

  const chooser = <CaseChooser category={category} value={complexity} onChange={(tier) => choose({ complexity: tier })} />;

  const lists = (
    <div id="calculator-choices" hidden={!placeFirst && !changing} className="grid gap-4 sm:grid-cols-2">
      <div data-visit-field="matter" className="space-y-2">
        <Label htmlFor="category" className="text-base font-semibold">Legal matter</Label>
        <Select items={CATEGORY_LABELS} value={category} onValueChange={(v) => choose({ category: v ?? "" })}>
          <SelectTrigger id="category" className="border-slate-300 text-base" {...missingProps("category", asked === "category")}>
            <SelectValue placeholder="Select category..." />
          </SelectTrigger>
          {/* Drawn outside this box, so the list carries the box's name for the visit events itself. */}
          <SelectContent data-visit-calc="cost_calculator" data-visit-field="matter">
            {CATEGORIES.map((cat) => (
              <SelectItem key={cat.slug} value={cat.slug}>
                {cat.displayName}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {asked === "category" && <MissingChoice id="category">Select a legal category first.</MissingChoice>}
      </div>

      <div data-visit-field="state" className="space-y-2">
        <Label htmlFor="state" className="text-base font-semibold">State</Label>
        <Select items={STATE_LABELS} value={stateCode} onValueChange={(v) => choose({ stateCode: v ?? "" })}>
          <SelectTrigger id="state" className="border-slate-300 text-base" {...missingProps("state", asked === "state")}>
            <SelectValue placeholder="Select state..." />
          </SelectTrigger>
          <SelectContent data-visit-calc="cost_calculator" data-visit-field="state">
            {STATES.map((state) => (
              <SelectItem key={state.code} value={state.code}>
                {state.name}
              </SelectItem>
            ))}
          </SelectContent>
        </Select>
        {asked === "state" && <MissingChoice id="state">Select a state first.</MissingChoice>}
      </div>
    </div>
  );

  return (
    <div className="lg:grid lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:gap-x-10">
      {/* Ad-exclusion zone: choices, consent and button (docs/ad-exclusion-zones.md). */}
      <div
        className="min-w-0 space-y-4 lg:col-start-1 lg:row-start-1"
        data-ad-exclusion-zone="calculator-widget"
        data-visit-calc="cost_calculator"
        data-visit-section="calculator"
      >
        {persistence.savedState && !cameBack && (
          <ContinueBanner
            onApply={handleApplySavedState}
            onDismiss={persistence.dismissBanner}
          />
        )}

        {placeFirst ? (
          <>
            {lists}
            {chooser}
          </>
        ) : (
          <>
            {chooser}
            <p className="flex flex-wrap items-center gap-x-3 text-base text-slate-900">
              <span>
                {CATEGORY_LABELS[category] ?? category}, {STATE_LABELS[stateCode] ?? stateCode}
              </span>{" "}
              <button
                type="button"
                aria-expanded={changing}
                aria-controls="calculator-choices"
                onClick={() => setChanging((open) => !open)}
                className={BUTTON_TEXT}
              >
                Change
              </button>
            </p>
            {lists}
          </>
        )}

        <TermsGateRow gate={termsGate} />
        <Button onClick={handleCalculate} disabled={loading} className="h-11 w-full px-6 text-base hover:bg-teal-800 sm:w-auto">
          {loading ? "Calculating..." : "Calculate Cost"}
        </Button>
        {error && (
          <p className="text-sm font-medium text-red-700" role="alert">
            {error}
          </p>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {answer && row
          ? `${caseCaption({ example: false, namePlace: true, category: row.category, stateCode: row.stateCode, complexity: row.complexity })}. ${figureBasis(row.category).resultLabel} ${formatCurrency(row.costRange.median)}.`
          : answer && collecting}
      </p>

      {row && (
        <CostResult
          results={rows}
          example={isExample}
          pending={pending}
          namePlace={namePlace}
          causesHref={causesHref}
          timingHref={timingHref}
          panelRef={resultRef}
          stateName={STATE_MAP.get(row.stateCode)?.name ?? row.stateCode}
          categoryName={CATEGORY_LABELS[row.category] ?? row.category}
          categorySlug={row.category}
          stateCode={row.stateCode}
          stateSlug={STATE_MAP.get(row.stateCode)?.slug}
          monetizationDisabled={monetizationDisabled}
          featuredPartners={featuredPartners}
        />
      )}

      {!row && collecting && (
        <div className="mt-6 lg:col-start-2 lg:row-start-1 lg:mt-0">
          <div ref={resultRef} className="scroll-mt-20 rounded-md bg-teal-50 p-4 sm:p-6">
            <p className="text-base text-slate-700">{collecting}</p>
          </div>
        </div>
      )}
    </div>
  );
}
