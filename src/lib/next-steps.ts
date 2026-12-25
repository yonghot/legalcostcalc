import type { ComparePreset } from "@/lib/compare-preset";
import { figureBasis } from "@/lib/constants/matter-basis";
import { proseState } from "@/lib/utils/format";

export type NextStepId =
  | "state_compare"
  | "compare_tool"
  | "divorce_court_facts"
  | "category_hub"
  | "guide"
  | "settlement_estimator"
  | "top_page"
  | "calculator"
  | "example_page"
  | "about";

export type NextStepPlacement = "answer" | "result" | "home" | "guide";

export interface NextStep {
  id: NextStepId;
  href: string;
  title: string;
  hint: string;
  /** What the comparison form holds when this step opens it. */
  preset?: ComparePreset;
}

export const DIVORCE_COURT_FACTS: NextStep = {
  id: "divorce_court_facts",
  href: "/divorce-cost-by-state",
  title: "Court filing fee and residency rule in each state",
  hint: "Quoted from official pages, each with the date it was read.",
};

export const compareWithAnother = (stateCode: string, stateName: string, matter: string): NextStep => ({
  id: "compare_tool",
  href: "/compare",
  title: `Compare ${proseState(stateName)} with ${stateCode === "DC" ? "a" : "another"} state`,
  hint: "Opens the comparison with this state and matter chosen.",
  preset: { state: stateCode, matter },
});

export function nextStepsFor(
  categorySlug: string | undefined,
  categoryName: string,
  state?: { code: string; name: string },
): NextStep[] {
  const steps: NextStep[] = [];
  if (categorySlug) {
    steps.push({
      id: "category_hub",
      href: `/category/${categorySlug}`,
      title: `Compare ${categoryName} ${figureBasis(categorySlug).inTitles} across states`,
      hint: "Estimates by state in one table.",
    });
    if (state) steps.push(compareWithAnother(state.code, state.name, categorySlug));
  }
  if (categorySlug === "divorce") steps.push(DIVORCE_COURT_FACTS);
  steps.push({
    id: "guide",
    href: "/how-legal-fees-work",
    title: "See how attorney fees are billed",
    hint: "Hourly, flat, and contingency billing explained.",
  });
  if (categorySlug === "personal-injury") {
    steps.push({
      id: "settlement_estimator",
      href: "/settlement-estimator",
      title: "See how much of a settlement is left after fees",
      hint: "An illustrative net amount after contingency fee and case costs.",
    });
  }
  return steps;
}
