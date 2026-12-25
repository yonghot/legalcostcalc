import { casePhrase } from "@/lib/constants/case-words";
import { figureBasis } from "@/lib/constants/matter-basis";
import { getModerateMedianCost } from "@/lib/page-index";
import { aOrAn, formatCurrency, lowerKeepAcronyms, proseState } from "@/lib/utils/format";
import { topTrafficPages } from "@/lib/top-traffic";
import { compareWithAnother, DIVORCE_COURT_FACTS, PLEA_OR_TRIAL_BILLING, type NextStep } from "@/lib/next-steps";

interface PageStepsInput {
  stateCode: string;
  stateSlug: string;
  stateName: string;
  categorySlug: string;
  categoryName: string;
  moderateMedian?: number | null;
}

function medianHint(
  categorySlug: string,
  where: string,
  own: number | null | undefined,
  other: string,
  theirs: number | null,
): string {
  if (!own || !theirs) return `The same matter in ${other}, tier by tier.`;
  const { median } = figureBasis(categorySlug);
  const inCase = casePhrase(categorySlug, "moderate");
  if (own === theirs) return `Both have ${aOrAn(median)} ${median} of ${formatCurrency(own)} ${inCase}.`;
  return `The ${median} ${inCase} is ${formatCurrency(own)} in ${where} and ${formatCurrency(theirs)} in ${other}.`;
}

export function pageNextSteps(input: PageStepsInput): NextStep[] {
  const { stateCode, stateSlug, stateName, categorySlug, categoryName, moderateMedian } = input;
  const figures = `${lowerKeepAcronyms(categoryName)} ${figureBasis(categorySlug).inTitles}`;
  const where = proseState(stateName);
  const steps: NextStep[] = categorySlug === "dui" ? [PLEA_OR_TRIAL_BILLING] : [];

  if (categorySlug === "personal-injury") {
    steps.push({
      id: "settlement_estimator",
      href: "/settlement-estimator",
      title: "See how much of a settlement is left after fees and costs",
      hint: "An illustrative figure for a contingency-fee case, not a prediction of any outcome.",
    });
  } else {
    const other = topTrafficPages({ categorySlug, limit: 2 }).find((p) => p.path !== `/${stateSlug}/${categorySlug}-cost`);
    if (other) {
      steps.push({
        id: "state_compare",
        href: other.path,
        title: `Compare ${figures} in ${proseState(other.stateName)}`,
        hint: medianHint(
          categorySlug,
          where,
          moderateMedian,
          proseState(other.stateName),
          getModerateMedianCost(other.stateCode, categorySlug),
        ),
      });
    } else {
      steps.push(compareWithAnother(stateCode, stateName, categorySlug));
    }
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

  steps.push({
    id: "category_hub",
    href: `/category/${categorySlug}`,
    title: `Compare ${figures} across states`,
    hint: "Estimates by state in one table.",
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
  steps.push({
    id: "guide",
    href: "/how-legal-fees-work",
    title: "See how attorney fees are billed",
    hint: "Hourly, flat, and contingency billing explained.",
  });
  steps.push({
    id: "compare_tool",
    href: "/compare",
    title: "Compare two states side by side",
    hint: "The same matter in two states, tier by tier.",
  });
  return steps;
}
