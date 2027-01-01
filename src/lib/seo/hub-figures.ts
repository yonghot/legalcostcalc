import { hubTitle } from "@/lib/constants/categories";
import { getLawyerRate } from "@/lib/services/lawyer-rate-service";
import { agreedDivorceCost, chapter13Cost, chapter7Cost } from "@/lib/services/national-cost-service";
import { childrenStep, coupleStep, duiTerms, postedFees, surveyYear, trustCoupleStep, willCoupleStep, type PriceStep } from "@/lib/services/posted-fees-service";
import { statewideFee } from "@/lib/services/divorce-court-facts-service";
import { getFacts, type FactKey } from "@/lib/services/official-facts-service";
import { lineAmount } from "@/components/seo/fact-group-section";
import { STATES } from "@/lib/constants/states";
import { tableFigure } from "@/lib/seo/table-words";
import { formatCurrency, proseState } from "@/lib/utils/format";

/** The figure on a matter's row of a state page, only where no other block of that page shows it. */
export const STATE_ROW_FACTS: Readonly<Record<string, readonly FactKey[]>> = {
  dui: ["dui/first-offense-penalty", "dui/first-offense-fine"],
  "criminal-defense": ["criminal-defense/offense-maximums"],
  bankruptcy: ["bankruptcy/filing-fee-chapter-7"],
  immigration: ["immigration/uscis-fee-n400"],
};

/** The question the page answers, where law firms' own prices have been read. */
const QUESTIONS: Readonly<Record<string, string>> = {
  bankruptcy: "How Much Does Bankruptcy Cost? Chapter 7 and 13",
  divorce: "How Much Does a Divorce Cost? Court and Lawyer Fees",
  dui: "How Much Does a DUI Lawyer Cost? Fees and Penalties",
  "estate-planning": "How Much Does a Will Cost? Wills, Trusts and Probate",
};

export const hubHeadline = (slug: string, displayName: string): string => QUESTIONS[slug] ?? hubTitle(displayName);

/** The year is the one the prices were read in. */
export const hubMetaTitle = (slug: string, displayName: string): { title: string; skipFit: boolean } =>
  QUESTIONS[slug] ? { title: `${QUESTIONS[slug]} (${surveyYear()})`, skipFit: true } : { title: hubTitle(displayName), skipFit: false };

/** The most the law of each place lets a court fine for a plain first offense, as the table gives it. */
export function firstDuiFines() {
  const tops = STATES.flatMap(({ code }) => {
    const words = tableFigure(code, "dui/first-offense-penalty")?.split(/;| plus /)[0] ?? "";
    const amounts = [...words.matchAll(/\$([\d,]+)/g)].map(([, amount]) => Number(amount!.replace(/,/g, "")));
    return amounts.length > 0 ? [Math.max(...amounts)] : [];
  }).sort((a, b) => a - b);
  const middle = tops[Math.floor(tops.length / 2)]!;
  return {
    read: tops.length,
    low: tops[0]!,
    middle,
    high: tops[tops.length - 1]!,
    atMiddle: tops.filter((top) => top === middle).length,
  };
}

const moreForTwo = ({ firms, same, least, middle, most }: PriceStep): string =>
  `${firms - same} of the ${firms} firms that post both prices ask more, ${formatCurrency(least)} to ${formatCurrency(most)} on top and ${formatCurrency(middle)} in the middle`;

/** What the prices of one and the same firm show. */
export function priceRaisedBy(slug: string): string | undefined {
  if (slug === "bankruptcy") {
    const { firms, same, least, most } = coupleStep();
    return `Chapter 7 as a couple: ${same} of the ${firms} firms that post both prices ask the same as for one person, and the others ask ${formatCurrency(least)} to ${formatCurrency(most)} more.`;
  }
  if (slug === "divorce") {
    const { firms, same, least, middle, most } = childrenStep();
    const asking = same === 0 ? `all ${firms} firms` : `${firms - same} of the ${firms} firms`;
    return `Minor children, when both spouses agree: ${asking} that post a flat fee both without and with children ask more with them, ${formatCurrency(least)} to ${formatCurrency(most)} on top and ${formatCurrency(middle)} in the middle. Firms whose price has the court's fee in it, or that do not say, count here; the chart leaves them out.`;
  }
  if (slug === "dui") {
    const { firms, trialExtra, trialIncluded, trialNotSaid, licenseHearing } = duiTerms();
    return `A trial: of the ${firms} firms, ${trialExtra} ask extra for one, ${trialIncluded} have it in the price and ${trialNotSaid} do not say. ${licenseHearing} of them name the license hearing as part of the price.`;
  }
  if (slug === "estate-planning") {
    return `A second person: for wills with powers of attorney and health care papers, ${moreForTwo(willCoupleStep())}. For a living trust, ${moreForTwo(trustCoupleStep())}.`;
  }
  return undefined;
}

const LEAD_FACTS: readonly [FactKey, string][] = [
  ["small-claims/claim-limit", "Small claims limit"],
  ["divorce/filing-fee", "Divorce court filing fee"],
  ["bankruptcy/filing-fee-chapter-7", "Chapter 7 bankruptcy court fee"],
];

/** Two official figures that stand further down the state page with their sources. */
export function stateLeadFigures(stateCode: string): string[] {
  return LEAD_FACTS.flatMap(([key, label]) => {
    const facts = getFacts(stateCode, key);
    const amount = key === "divorce/filing-fee" ? statewideFee(stateCode) : facts.length === 1 ? lineAmount(facts[0]!) : null;
    return amount ? [`${label}: ${amount}.`] : [];
  }).slice(0, 2);
}

const MAX_DESCRIPTION = 160;

const fitDescription = (candidates: readonly string[]): string =>
  candidates.find((c) => c.length <= MAX_DESCRIPTION) ?? candidates[candidates.length - 1]!;

export function stateDescription(stateCode: string, stateName: string): string {
  const where = proseState(stateName);
  const rate = getLawyerRate(stateCode);
  const first = stateLeadFigures(stateCode)[0] ?? "";
  const hour = rate ? `Lawyers in ${where} average ${formatCurrency(rate)} an hour (Clio).` : `Legal costs in ${where}.`;
  return fitDescription([
    `${hour} ${first} Court and government figures, each with its source.`,
    `${hour} ${first} Official figures with sources.`,
    `${hour} Court and government figures, each with its source.`,
  ]).replace(/ {2,}/g, " ");
}

const TABLE_SUBJECT: Readonly<Record<string, string>> = {
  "personal-injury": "Time limit and court fee for an injury claim",
  "real-estate": "Transfer tax on a home sale",
};

export function categoryDescription(categorySlug: string): string {
  if (categorySlug === "bankruptcy") {
    return `Chapter 7 with a lawyer: about ${formatCurrency(chapter7Cost().total)}. Chapter 13: about ${formatCurrency(chapter13Cost().total)}. Court fee plus the middle posted fee, with all 50 states and DC listed.`;
  }
  if (categorySlug === "divorce") {
    return `About ${formatCurrency(agreedDivorceCost().total)} with a lawyer if you both agree: court fee plus the middle posted fee. Court fees and waiting periods, with all 50 states and DC listed.`;
  }
  if (categorySlug === "dui") {
    const { firms, middle } = postedFees("dui-first")!;
    return `About ${formatCurrency(middle)} for a first DUI, the middle of ${firms} posted flat fees. Fines, jail and license suspension for a first offense, with all 50 states and DC listed.`;
  }
  if (categorySlug === "estate-planning") {
    return `A will: about ${formatCurrency(postedFees("will")!.middle)}. A living trust: about ${formatCurrency(postedFees("trust")!.middle)}. Middle prices that law firms post, and the small estate limit, with all 50 states and DC listed.`;
  }
  if (categorySlug === "criminal-defense") {
    const read = STATES.filter(({ code }) => tableFigure(code, "criminal-defense/offense-maximums")).length;
    return `Longest sentences, highest fines and the fee for a public defender in the ${read} states read so far, each from an official page with its source.`;
  }
  const subject = TABLE_SUBJECT[categorySlug];
  if (!subject) return "Government fees for immigration forms from the official pages, and what an hour of a lawyer costs on average.";
  return fitDescription([
    `${subject}, listed for all 50 states and DC. Figures come from official pages, each with its source.`,
    `${subject} for all 50 states and DC, with official sources.`,
  ]);
}
