"use client";

import { useState, useRef, useCallback } from "react";
import Link from "next/link";
import { Button } from "@/components/ui/button";
import { STATE_MAP } from "@/lib/constants/states";
import { AnswerDetails, AnswerPanel } from "./answer-panel";
import { CaseChooser } from "./case-chooser";
import { CostResult } from "./cost-result";
import { CATEGORY_LABELS, PlaceLists, STATE_LABELS } from "./place-lists";
import { useCostPair } from "@/lib/hooks/use-calculate-cost";
import { useKept } from "@/lib/hooks/use-kept";
import { useTermsGate, TermsGateRow } from "@/components/compliance/TermsGate";
import { trackEvent } from "@/lib/analytics";
import { calcBlocked } from "@/lib/visit-events";
import { shouldFireCalculatorComplete } from "@/lib/utils/calc-funnel";
import { useCalculatorPersistence } from "@/lib/hooks/use-calculator-persistence";
import { ContinueBanner } from "@/components/shared/continue-banner";
import {
  buildAnswer,
  entryProblem,
  exampleAnswer,
  isHourly,
  money,
  papersOf,
  postedFor,
  startMode,
  totalOf,
  type Answer,
  type Entries,
} from "@/lib/calculator-answer";
import { answerCaption } from "@/lib/case-caption";
import { focusBox } from "@/lib/utils/focus-box";
import { revealAnswer } from "@/lib/utils/reveal-answer";
import { BUTTON_TEXT, STANDALONE_LINK } from "@/lib/utils/styles";
import type { FeaturedPartner } from "@/lib/monetization";
import type { CostPair } from "@/lib/types/cost-pair";

interface CostCalculatorProps {
  initialCategory?: string;
  initialState?: string;
  /** Rate and filing fees of the page's own matter and state: the example before a press is made from it. */
  pair?: CostPair | null;
  /** The two lists come first even though matter and state are filled in (home). */
  askPlace?: boolean;
  /** True on embed/iframe surfaces: no ads, CTA or partner content inside a third-party frame. */
  monetizationDisabled?: boolean;
  /** Parsed on the server by the page; threads to the partner table below the result. */
  featuredPartners?: FeaturedPartner[];
}

type Choice = Entries & { category: string; stateCode: string };

// Only these selector values are ever saved (sensitive site): never hours, rate, quote or amounts.
type PersistedCostCalculatorFields = {
  category: string;
  stateCode: string;
};
const PERSISTENCE_ALLOWED_FIELDS: readonly (keyof PersistedCostCalculatorFields)[] = ["category", "stateCode"];

export function CostCalculator({
  initialCategory,
  initialState,
  pair: own = null,
  askPlace,
  monetizationDisabled,
  featuredPartners,
}: CostCalculatorProps) {
  const keepAs = ["cost", askPlace && "home", initialCategory, initialState].join("|");
  const [category, setCategory] = useKept(`${keepAs}|category`, initialCategory || "");
  const [stateCode, setStateCode] = useKept(`${keepAs}|state`, initialState || "");
  const [chosenMode, setMode] = useKept<Entries["mode"] | null>(`${keepAs}|mode`, null);
  const [hours, setHours] = useKept(`${keepAs}|hours`, "");
  const [rate, setRate] = useKept<string | null>(`${keepAs}|rate`, null);
  const [quote, setQuote] = useKept(`${keepAs}|quote`, "");
  const [filing, setFiling] = useKept(`${keepAs}|filing`, "");
  const [answer, setAnswer] = useKept<Answer | null>(`${keepAs}|answer`, null);
  const [pressed, setPressed] = useState(false);
  const [changing, setChanging] = useState(false);
  const mode = chosenMode ?? (hours.trim() ? "hours" : quote.trim() ? "quote" : startMode(category));
  const placeFirst = Boolean(askPlace || !initialCategory || !initialState);
  const missing = !category ? "category" : !stateCode ? "state" : null;
  const asked = pressed ? missing : null;
  const hourly = isHourly(category);
  const problem = pressed ? entryProblem({ mode, hours, rate, quote, filing }) : null;

  const { pair, load, loading, error } = useCostPair(keepAs, own, category, stateCode);
  const [cameBack] = useState(() => answer !== null);
  const resultRef = useRef<HTMLDivElement>(null);
  const termsGate = useTermsGate();
  // True once a press has passed the consent box: from then on a change calculates by itself.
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

  /** `show`: a press. `count`: a press or a list, not each key typed. */
  const runCalculate = useCallback(
    async (choice: Choice, show: boolean, count: boolean) => {
      const { stale, pair } = await load(choice.category, choice.stateCode);
      if (stale || !pair) return;
      const next = buildAnswer(pair, choice);
      if (!next) {
        if (show && !pair.rate) calcBlocked("unmatched", "state");
        return;
      }
      setAnswer(next);
      if (show) revealAnswer(resultRef);
      if (!count) return;
      const effCategory = choice.category;
      const now = Date.now();
      if (shouldFireCalculatorComplete(hasUserInteractedRef.current, lastCompleteAtRef.current[effCategory], now)) {
        lastCompleteAtRef.current[effCategory] = now;
        // Sensitive site: the event carries its name, calc_type and site, never an input-derived value.
        trackEvent("calculator_complete", { calc_type: effCategory });
      }
      persistence.save({ category: choice.category, stateCode: choice.stateCode });
      persistence.recordRecent(effCategory);
    },
    [load, setAnswer, persistence],
  );

  const handleCalculate = useCallback(async () => {
    setPressed(true);
    if (missing) {
      calcBlocked("missing", missing === "category" ? "matter" : "state");
      focusBox(missing);
      return;
    }
    const wrong = entryProblem({ mode, hours, rate, quote, filing });
    if (wrong) {
      calcBlocked(wrong.reason, wrong.box);
      focusBox(wrong.box);
      return;
    }
    if (!termsGate.requireConsent()) return;
    armedRef.current = true;
    markInteracted();
    await runCalculate({ category, stateCode, mode, hours, rate, quote, filing }, true, true);
  }, [missing, termsGate, markInteracted, runCalculate, category, stateCode, mode, hours, rate, quote, filing]);

  const apply = useCallback(
    (next: Partial<Choice>, count: boolean) => {
      if (next.category !== undefined) setCategory(next.category);
      if (next.stateCode !== undefined) setStateCode(next.stateCode);
      if (next.mode !== undefined) setMode(next.mode);
      if (next.hours !== undefined) setHours(next.hours);
      if (next.rate !== undefined) setRate(next.rate);
      if (next.quote !== undefined) setQuote(next.quote);
      if (next.filing !== undefined) setFiling(next.filing);
      const choice = { category, stateCode, mode, hours, rate, quote, filing, ...next };
      if (!isHourly(choice.category)) return;
      if (armedRef.current && termsGate.agreed && choice.category && choice.stateCode) void runCalculate(choice, false, count);
      // The rate box follows the state before any press.
      else if (next.category !== undefined || next.stateCode !== undefined) void load(choice.category, choice.stateCode);
    },
    [category, stateCode, mode, hours, rate, quote, filing, termsGate.agreed, runCalculate, load,
      setCategory, setStateCode, setMode, setHours, setRate, setQuote, setFiling],
  );

  const choose = useCallback(
    (next: Partial<Choice>, count = true) => {
      markInteracted();
      apply(next, count);
    },
    [markInteracted, apply],
  );

  const handleApplySavedState = useCallback(() => {
    persistence.restore((fields) => {
      apply(
        {
          ...(fields.category !== undefined && { category: fields.category }),
          ...(fields.stateCode !== undefined && { stateCode: fields.stateCode }),
        },
        true,
      );
    }, persistence.savedState?.fields.category);
  }, [persistence, apply]);

  // The example is the page's own pair; the answer is what was asked, never what is selected now.
  const example = own && isHourly(own.category) ? exampleAnswer(own, filing) : null;
  const shown = hourly ? (answer ?? example) : null;
  const other = shown && ((category && category !== shown.category) || (stateCode && stateCode !== shown.stateCode) || mode !== shown.mode);
  const kind = answer ? "yours" : other ? "pending" : "example";
  const ofThisPage = !placeFirst && shown?.category === initialCategory && shown?.stateCode === initialState;
  const namePlace = Boolean(shown) && (kind === "pending" || !ofThisPage);
  // Never a link with the chosen matter or state in it (sensitive site).
  const causesHref = monetizationDisabled ? undefined : ofThisPage ? "#how-costs-work" : "/how-legal-fees-work";
  const postedHref = causesHref?.startsWith("#") && shown ? `/category/${shown.category}#posted-prices` : undefined;
  const timingHref = causesHref?.startsWith("#") && shown?.category === "bankruptcy" ? "#when-costs-come-up" : undefined;

  return (
    <>
      <div
        className="grid gap-y-4 lg:grid-cols-[minmax(0,58fr)_minmax(0,42fr)] lg:grid-rows-[auto_1fr] lg:gap-x-10"
        data-visit-calc="cost_calculator"
        data-visit-section="calculator"
      >
        {/* First in the page: a phone shows the figure before the boxes. */}
        <div ref={resultRef} data-visit-section="answer" className="min-w-0 scroll-mt-20 lg:col-start-2 lg:row-start-1">
          {shown && <AnswerPanel answer={shown} kind={kind} namePlace={namePlace} postedHref={postedHref} />}
          {!hourly && (
            <div className="rounded-md bg-teal-50 p-3 sm:p-6">
              <p className="text-base text-slate-900">On this site a personal injury case is worked out from the settlement, not from hours.</p>
              <Link href="/settlement-estimator" className={STANDALONE_LINK}>
                Work out what is left of a settlement
              </Link>
            </div>
          )}
        </div>

        {/* Ad-exclusion zone: choices, consent and button (docs/ad-exclusion-zones.md). */}
        <div className="min-w-0 space-y-4 lg:col-start-1 lg:row-span-2 lg:row-start-1" data-ad-exclusion-zone="calculator-widget">
          {persistence.savedState && !cameBack && (
            <ContinueBanner onApply={handleApplySavedState} onDismiss={persistence.dismissBanner} />
          )}

          {!placeFirst && (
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
          )}
          <PlaceLists
            hidden={!placeFirst && !changing}
            category={category}
            stateCode={stateCode}
            missing={asked}
            onCategory={(value) => choose({ category: value })}
            // A rate box that was emptied follows the new state again.
            onState={(value) => choose({ stateCode: value, ...(rate?.trim() === "" && { rate: null }) })}
          />

          {hourly && (
            <>
              <CaseChooser
                fees={pair?.fees ?? []}
                papers={papersOf(pair)}
                posted={pair && postedFor(pair, filing)}
                filing={filing}
                mode={mode}
                hours={hours}
                rate={rate ?? String(pair?.rate ?? "")}
                quote={quote}
                stateName={STATE_MAP.get(stateCode)?.name ?? ""}
                ownRate={rate !== null}
                problem={problem}
                onFiling={(id) => choose({ filing: id })}
                onMode={(next) => choose({ mode: next })}
                onType={(box, value) => choose({ [box]: value }, false)}
              />
              <TermsGateRow gate={termsGate} />
              <Button onClick={handleCalculate} disabled={loading} className="h-11 w-full px-6 text-base hover:bg-teal-800 sm:w-auto">
                {loading ? "Loading..." : "Show the cost"}
              </Button>
            </>
          )}
          {error && (
            <p className="text-sm font-medium text-red-700" role="alert">
              {error}
            </p>
          )}
        </div>

        {shown && (
          <div className="min-w-0 self-start lg:col-start-2 lg:row-start-2">
            <AnswerDetails answer={shown} causesHref={causesHref} timingHref={timingHref} />
          </div>
        )}
      </div>

      <p className="sr-only" aria-live="polite">
        {answer && hourly
          ? `${answerCaption({ kind: "yours", mode: answer.mode, category: answer.category, stateCode: answer.stateCode, namePlace: true })}. Total ${money(totalOf(answer))}.`
          : ""}
      </p>

      {answer && hourly && (
        <CostResult
          stateName={STATE_MAP.get(answer.stateCode)?.name ?? answer.stateCode}
          categoryName={CATEGORY_LABELS[answer.category] ?? answer.category}
          categorySlug={answer.category}
          stateCode={answer.stateCode}
          stateSlug={STATE_MAP.get(answer.stateCode)?.slug}
          monetizationDisabled={monetizationDisabled}
          featuredPartners={featuredPartners}
        />
      )}
    </>
  );
}
