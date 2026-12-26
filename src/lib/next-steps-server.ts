import { figureBasis } from "@/lib/constants/matter-basis";
import { lowerKeepAcronyms, proseState } from "@/lib/utils/format";
import { topTrafficPages } from "@/lib/top-traffic";
import { compareWithAnother, DIVORCE_COURT_FACTS, PLEA_OR_TRIAL_BILLING, type NextStep } from "@/lib/next-steps";

interface PageStepsInput {
  stateCode: string;
  stateName: string;
  categorySlug: string;
  categoryName: string;
}

const GUIDE: NextStep = {
  id: "guide",
  href: "/how-legal-fees-work",
  title: "See how attorney fees are billed",
  hint: "Hourly, flat, and contingency billing explained.",
};

export function pageNextSteps({ stateCode, stateName, categorySlug, categoryName }: PageStepsInput): NextStep[] {
  const steps: NextStep[] = [];
  if (categorySlug === "dui") steps.push(PLEA_OR_TRIAL_BILLING);
  // A personal injury case is not billed by the hour, so there is no hourly comparison to open.
  if (categorySlug !== "personal-injury") steps.push(compareWithAnother(stateCode, stateName, categorySlug));
  if (categorySlug === "divorce") steps.push(DIVORCE_COURT_FACTS);
  if (categorySlug !== "dui") steps.push(GUIDE);
  steps.push({
    id: "category_hub",
    href: `/category/${categorySlug}`,
    title: `See ${lowerKeepAcronyms(categoryName)} figures across states`,
    hint: "Official figures side by side.",
  });
  return steps;
}

export function homeNextSteps(): NextStep[] {
  const steps: NextStep[] = [];
  const top = topTrafficPages({ limit: 1 })[0];
  if (top) {
    steps.push({
      id: "top_page",
      href: top.path,
      title: `See ${lowerKeepAcronyms(top.categoryName)} ${figureBasis(top.categorySlug).inTitles} in ${proseState(top.stateName)}`,
      hint: "Ranked by page views.",
    });
  }
  steps.push(GUIDE, {
    id: "compare_tool",
    href: "/compare",
    title: "Compare two states side by side",
    hint: "The same matter and hours in two states.",
  });
  return steps;
}
