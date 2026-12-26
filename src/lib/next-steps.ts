import type { ComparePreset } from "@/lib/compare-preset";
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

export type NextStepPlacement = "answer" | "result" | "home" | "guide" | "settlement";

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

export const PLEA_OR_TRIAL_BILLING: NextStep = {
  id: "guide",
  href: "/how-legal-fees-work#hourly-billing",
  title: "Flat fee or hourly: how a plea and a trial are usually billed",
  hint: "General patterns. We have no dollar figure for either.",
};

/** Where the DUI figures stand without the box that says it. */
export const NOT_PLEA_OR_TRIAL = { href: PLEA_OR_TRIAL_BILLING.href, label: "Not a plea or trial price: see how each is usually billed" };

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
  const steps: NextStep[] = categorySlug === "dui" ? [PLEA_OR_TRIAL_BILLING] : [];
  if (categorySlug) {
    steps.push({
      id: "category_hub",
      href: `/category/${categorySlug}`,
      title: categorySlug === "immigration" ? "USCIS fees for the main immigration forms" : `${categoryName} fees and limits across states`,
      hint: categorySlug === "immigration" ? "Federal figures, each with its source." : "Official figures, state by state.",
    });
    if (state && categorySlug !== "personal-injury") steps.push(compareWithAnother(state.code, state.name, categorySlug));
  }
  if (categorySlug === "divorce") steps.push(DIVORCE_COURT_FACTS);
  if (categorySlug !== "dui") {
    steps.push({
      id: "guide",
      href: "/how-legal-fees-work",
      title: "See how attorney fees are billed",
      hint: "Hourly, flat, and contingency billing explained.",
    });
  }
  if (categorySlug === "personal-injury") {
    steps.push({
      id: "settlement_estimator",
      href: "/settlement-estimator",
      title: "See how much of a settlement is left after fees and costs",
      hint: "What is left after the fee, case costs and any medical bills you enter.",
    });
  }
  return steps;
}
