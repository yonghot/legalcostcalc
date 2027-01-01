import { MATTER_TABLE_FACTS } from "@/lib/constants/fact-groups";
import { STATE_MAP } from "@/lib/constants/states";
import { filingFeeSentences, getDivorceFacts, statewideFee, type FeeValue } from "@/lib/services/divorce-court-facts-service";
import { getFacts, type FactKey, type OfficialFact } from "@/lib/services/official-facts-service";
import type { CategoryInfo } from "@/lib/types/category";
import type { StateInfo } from "@/lib/types/state";
import { datedAmount } from "@/lib/utils/dated-amount";
import { aOrAn, formatCurrency, formatFee, proseState } from "@/lib/utils/format";

const MAX_TITLE = 60;
const MAX_DESCRIPTION = 155;

/** The court fees of the two chapters, as the federal schedule states them. */
export function bankruptcyCourtFees(stateCode: string): { chapter7: string; chapter13: string } {
  return {
    chapter7: datedAmount(getFacts(stateCode, "bankruptcy/filing-fee-chapter-7")[0]!)!,
    chapter13: datedAmount(getFacts(stateCode, "bankruptcy/filing-fee-chapter-13")[0]!)!,
  };
}

/** "$5,000", or "$5,000 to $12,300" across a state's districts; null where no amount was read. */
export function chapter13LawyerFee(stateCode: string): string | null {
  const facts = getFacts(stateCode, "bankruptcy/chapter-13-lawyer-fee").filter((fact) => fact.amount);
  if (facts.length === 0) return null;
  const range = (amounts: string[]): string => {
    const sorted = amounts.map((amount) => Number(amount.replace(/[$,]/g, ""))).sort((a, b) => a - b);
    const low = formatCurrency(sorted[0]!);
    const high = formatCurrency(sorted[sorted.length - 1]!);
    return low === high ? low : `${low} to ${high}`;
  };
  const changing = facts.find((fact) => fact.upcoming?.amount)?.upcoming;
  return datedAmount({
    amount: range(facts.map((fact) => fact.amount!)),
    upcoming: changing ? { date: changing.date, amount: range(facts.map((fact) => fact.upcoming?.amount ?? fact.amount!)) } : null,
  });
}

const SHORT_AMOUNT = 24;

const sentences = (text: string): string[] => text.split(/(?<=[.)])\s+(?=[A-Z0-9])/);

const shortFigures = (stateCode: string, keys: readonly FactKey[]): string[] =>
  keys.flatMap((key) => {
    const facts: readonly OfficialFact[] = getFacts(stateCode, key);
    const amounts = new Set(facts.map((fact) => fact.amount));
    const fact = facts[0];
    if (!fact?.amount || amounts.size > 1 || fact.amount.length > SHORT_AMOUNT) return [];
    return [`${fact.label}: ${datedAmount(fact)}.`];
  });

/** Chapter 13 in the lead: one court's own words, or the range where districts differ. */
export function chapter13Lead(stateCode: string): string | null {
  const range = chapter13LawyerFee(stateCode);
  if (!range) return null;
  const facts = getFacts(stateCode, "bankruptcy/chapter-13-lawyer-fee");
  const paid = "Part of it can be paid through the repayment plan.";
  if (facts.length === 1) return `${facts[0]!.summary} ${paid}`;
  const unread = facts.filter((fact) => !fact.amount).map((fact) => ` We have no figure for the ${fact.place}.`);
  return `Each bankruptcy court district here has its own rule for a Chapter 13 lawyer's fee, with figures of ${range}. They come with conditions and are not a quote.${unread.join("")} ${paid}`;
}

/** What a court in the state has said about a Chapter 7 lawyer's fee. */
export const chapter7LawyerFee = (stateCode: string): readonly OfficialFact[] => getFacts(stateCode, "bankruptcy/chapter-7-lawyer-fee");
const NO_WILL_FIGURE = "We have no official figure for drafting a will or trust; the figures below are about probate.";

const ESTATE_FEE_VERB: Readonly<Record<string, string>> = { CA: "sets", FL: "presumes", IA: "caps", WY: "sets" };

function estateFigures(stateCode: string): string[] {
  const verb = ESTATE_FEE_VERB[stateCode];
  const fee = verb ? getFacts(stateCode, "estate-planning/probate-fee")[0] : undefined;
  const agreed = stateCode === "FL" ? "; another fee can be agreed" : "";
  return [
    NO_WILL_FIGURE,
    ...(fee ? [`${STATE_MAP.get(stateCode)!.name} law ${verb} the estate lawyer's ordinary probate fee: ${fee.amount}${agreed}.`] : []),
    ...shortFigures(stateCode, ["estate-planning/small-estate-limit"]),
  ];
}

// The lead takes the fee alone; its conditions stand with the court fees further down.
const divorceFigures = (stateCode: string): string[] => filingFeeSentences(stateCode).slice(0, 1);

/** The fee for a search description: the statewide figure, or the county summary, or its range where that is too long. */
function describedFee(stateCode: string, room: number): string[] {
  const statewide = statewideFee(stateCode);
  if (statewide) return [`Court filing fee: ${statewide}.`];
  const fee = getDivorceFacts(stateCode).filingFee;
  if (fee.status !== "set-locally" || fee.amount === undefined) return [];
  const full = `Court filing fee: ${fee.summary}.`;
  if (full.length <= room) return [full];
  const read = fee.places!;
  const unit = read.every((place) => place.name.endsWith(" Parish")) ? "parishes" : "counties";
  const where = read.length === 1 ? read[0]!.name : `${read.length} ${unit} we read`;
  const top = (value: FeeValue): number => (typeof value === "number" ? value : value[1]);
  const children = fee.withChildren !== undefined && top(fee.withChildren) > top(fee.amount) ? top(fee.withChildren) : null;
  const more = children === null ? "" : `, up to ${formatFee(children)} with minor children`;
  return [`Court filing fee: ${formatFee(fee.amount)} in ${where}${more}.`];
}

function duiFigures(stateCode: string): string[] {
  const penalty = getFacts(stateCode, "dui/first-offense-penalty")[0] ?? getFacts(stateCode, "dui/first-offense-fine")[0];
  const program = getFacts(stateCode, "dui/required-program-fee")[0];
  if (!penalty) return [];
  const [first, second] = sentences(penalty.summary);
  const license = getFacts(stateCode, "dui/license-suspension")[0];
  return [
    /\$\d/.test(first!) || !second ? first! : `${first} ${second}`,
    // A suspension that changes on a set date is said with its date; alone, a length misleads.
    ...(license?.upcoming?.amount ? [`${license.label}: ${datedAmount(license)}.`] : []),
    ...(program?.amount ? [`${program.label}: ${datedAmount(program)}.`] : []),
  ];
}

/** The license rule's own sentence on the hearing deadline, or on a court doing it instead. */
export function hearingDeadline(stateCode: string): string | null {
  const license = getFacts(stateCode, "dui/license-suspension")[0];
  const found = sentences(license?.summary ?? "").filter(
    (text) =>
      (/hearing|contest|review/i.test(text) && /\d+ (?:calendar |business )?days/.test(text)) ||
      /\bprompt hearing\b|\bcourt (?:orders|revokes) the license\b/i.test(text),
  );
  return found.length > 0 ? found.join(" ") : null;
}

/** The state's main figures for a matter, as short sentences for the lead. */
export function leadFigures(stateCode: string, categorySlug: string): string[] {
  if (categorySlug === "bankruptcy") {
    const { chapter7, chapter13 } = bankruptcyCourtFees(stateCode);
    const lawyer = chapter13Lead(stateCode);
    const said = chapter7LawyerFee(stateCode);
    const where = proseState(STATE_MAP.get(stateCode)!.name);
    return [
      `The court fee is ${chapter7} for Chapter 7 and ${chapter13} for Chapter 13.`,
      ...said.map((fact) => fact.summary),
      ...(lawyer ? [lawyer] : []),
      ...(said.length === 0 ? [`We have no official figure for what a Chapter 7 lawyer charges in ${where}.`] : []),
    ];
  }
  // No personal injury figure here: a deadline or fee limit cut to its amount drops the case it applies to.
  if (categorySlug === "personal-injury") return [];
  if (categorySlug === "divorce") return divorceFigures(stateCode);
  if (categorySlug === "dui") return duiFigures(stateCode);
  if (categorySlug === "estate-planning") return estateFigures(stateCode);
  return shortFigures(
    stateCode,
    categorySlug === "immigration" ? ["immigration/uscis-fee-i130"] : (MATTER_TABLE_FACTS[categorySlug] ?? []),
  );
}

/** The figures a search description may quote: never a sentence that only says one is missing. */
function describedFigures(stateCode: string, categorySlug: string, room: number): string[] {
  const figures = leadFigures(stateCode, categorySlug);
  if (categorySlug === "divorce") return describedFee(stateCode, room);
  if (categorySlug === "dui") return figures.slice(0, 1);
  if (categorySlug === "estate-planning") return figures.slice(1);
  return figures;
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
      chapter7LawyerFee(state.code).length > 0
        ? [`${lead}, and what the court says about lawyers' fees.`, `${lead}.`]
        : lawyer
        ? [`${lead}, and the court rule on a Chapter 13 lawyer's fee.`, `${lead}.`]
        : [`${lead}, and when the Chapter 7 fee can be waived.`, `${lead}.`],
      MAX_DESCRIPTION,
    );
  }
  if (category.slug === "personal-injury") {
    const also = [
      ...(getFacts(state.code, "personal-injury/time-limit").length > 0 ? ["the deadline to sue"] : []),
      ...(getFacts(state.code, "personal-injury/court-filing-fee").length > 0 ? ["the court fee"] : []),
    ];
    const split = `What is left of an injury settlement in ${where} after the lawyer's share`;
    return fit([...(also.length > 0 ? [`${split}, with ${also.join(" and ")}.`] : []), `${split}.`], MAX_DESCRIPTION);
  }
  const own = "Average hourly lawyer rate and official figures, with sources.";
  const lead = `What ${aOrAn(category.proseLabel)} ${category.proseLabel} costs in ${where}.`;
  const figures = describedFigures(state.code, category.slug, MAX_DESCRIPTION - lead.length - 1);
  return fit(
    [
      ...(figures.length > 1 ? [`${lead} ${figures.join(" ")} ${own}`] : []),
      ...figures.map((figure) => `${lead} ${figure} ${own}`),
      ...figures.map((figure) => `${lead} ${figure}`),
      `${lead} ${own}`,
      `${category.displayName} in ${where}. ${own}`,
    ],
    MAX_DESCRIPTION,
  );
}
