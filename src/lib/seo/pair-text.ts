import { MATTER_TABLE_FACTS } from "@/lib/constants/fact-groups";
import { getFacts, type OfficialFact } from "@/lib/services/official-facts-service";
import type { CategoryInfo } from "@/lib/types/category";
import type { StateInfo } from "@/lib/types/state";
import { aOrAn, formatCurrency, proseState } from "@/lib/utils/format";

const MAX_TITLE = 60;
const MAX_DESCRIPTION = 155;

/** The court fees of the two chapters, as the federal schedule states them. */
export function bankruptcyCourtFees(stateCode: string): { chapter7: string; chapter13: string } {
  return {
    chapter7: getFacts(stateCode, "bankruptcy/filing-fee-chapter-7")[0]!.amount!,
    chapter13: getFacts(stateCode, "bankruptcy/filing-fee-chapter-13")[0]!.amount!,
  };
}

/** "$5,000", or "$5,000 to $12,300" across a state's districts; null where no amount was read. */
export function chapter13LawyerFee(stateCode: string): string | null {
  const amounts = getFacts(stateCode, "bankruptcy/chapter-13-lawyer-fee")
    .flatMap((fact) => (fact.amount ? [Number(fact.amount.replace(/[$,]/g, ""))] : []))
    .sort((a, b) => a - b);
  if (amounts.length === 0) return null;
  const low = formatCurrency(amounts[0]!);
  const high = formatCurrency(amounts[amounts.length - 1]!);
  return low === high ? low : `${low} to ${high}`;
}

const SHORT_AMOUNT = 24;

/** The state's main figures for a matter, as short sentences for the lead. */
export function leadFigures(stateCode: string, categorySlug: string): string[] {
  if (categorySlug === "bankruptcy") {
    const { chapter7, chapter13 } = bankruptcyCourtFees(stateCode);
    const lawyer = chapter13LawyerFee(stateCode);
    return [
      `The court fee is ${chapter7} for Chapter 7 and ${chapter13} for Chapter 13.`,
      ...(lawyer
        ? [`For Chapter 13, courts here name a lawyer's fee of ${lawyer}, and part of it can be paid through the repayment plan.`]
        : []),
    ];
  }
  // No personal injury figure here: a deadline or fee limit cut to its amount drops the case it applies to.
  if (categorySlug === "personal-injury") return [];
  const keys =
    categorySlug === "immigration"
        ? (["immigration/uscis-fee-i130"] as const)
        : (MATTER_TABLE_FACTS[categorySlug] ?? []);
  return keys.flatMap((key) => {
    const facts: readonly OfficialFact[] = getFacts(stateCode, key);
    const amounts = new Set(facts.map((fact) => fact.amount));
    const fact = facts[0];
    if (!fact?.amount || amounts.size > 1 || fact.amount.length > SHORT_AMOUNT) return [];
    return [`${fact.label}: ${fact.amount}.`];
  });
}

const fit = (candidates: readonly string[], max: number): string =>
  candidates.find((text) => text.length <= max) ?? candidates[candidates.length - 1]!;

// The question people type, then a shorter form for long state names.
const TITLES: Readonly<Record<string, readonly string[]>> = {
  divorce: ["How Much Does a Divorce Cost in {s}?"],
  dui: ["How Much Does a DUI Lawyer Cost in {s}?"],
  "personal-injury": ["What Does a Personal Injury Lawyer Charge in {s}?", "Personal Injury Lawyer Fees in {s}"],
  bankruptcy: ["How Much Does a Bankruptcy Lawyer Cost in {s}?", "What Does a Bankruptcy Lawyer Cost in {s}?"],
  "real-estate": ["How Much Does a Real Estate Lawyer Cost in {s}?", "Real Estate Lawyer Cost in {s}"],
  "estate-planning": ["How Much Does Estate Planning Cost in {s}?"],
  "criminal-defense": ["How Much Does a Criminal Defense Lawyer Cost in {s}?", "Criminal Defense Lawyer Cost in {s}"],
  immigration: ["How Much Does an Immigration Lawyer Cost in {s}?", "Immigration Lawyer Cost in {s}"],
};

export function pairTitle(category: CategoryInfo, state: StateInfo): string {
  return fit(
    TITLES[category.slug]!.map((title) => title.replace("{s}", state.name)),
    MAX_TITLE,
  );
}

export function pairDescription(category: CategoryInfo, state: StateInfo): string {
  const where = proseState(state.name);
  if (category.slug === "bankruptcy") {
    const { chapter7, chapter13 } = bankruptcyCourtFees(state.code);
    const lawyer = chapter13LawyerFee(state.code);
    const lead = `Bankruptcy lawyer costs in ${where}: average hourly rate, ${chapter7} and ${chapter13} court fees`;
    return fit(
      lawyer
        ? [`${lead}, and a Chapter 13 lawyer fee of ${lawyer}.`, `${lead}, Chapter 13 lawyer fee ${lawyer}.`, `${lead}.`]
        : [`${lead}, and when the Chapter 7 fee can be waived.`, `${lead}.`],
      MAX_DESCRIPTION,
    );
  }
  const own =
    category.slug === "personal-injury"
      ? getFacts(state.code, "fees/contingency-limit").length > 0
        ? "How a settlement is split, the rule on the lawyer's share and court figures."
        : "How a settlement is split, with official court figures."
      : "Average hourly lawyer rate and official figures, with sources.";
  const lead = `What ${aOrAn(category.proseLabel)} ${category.proseLabel} costs in ${where}.`;
  const figures = leadFigures(state.code, category.slug);
  return fit(
    [
      ...(figures.length > 1 ? [`${lead} ${figures.join(" ")} ${own}`] : []),
      ...figures.map((figure) => `${lead} ${figure} ${own}`),
      `${lead} ${own}`,
      `${category.displayName} in ${where}. ${own}`,
    ],
    MAX_DESCRIPTION,
  );
}
