import { getLawyerRate } from "@/lib/services/lawyer-rate-service";
import { statewideFee } from "@/lib/services/divorce-court-facts-service";
import { getFacts, type FactKey } from "@/lib/services/official-facts-service";
import { lineAmount } from "@/components/seo/fact-group-section";
import { formatCurrency, proseState } from "@/lib/utils/format";

/** The figure on a matter's row of a state page, only where no other block of that page shows it. */
export const STATE_ROW_FACTS: Readonly<Record<string, readonly FactKey[]>> = {
  dui: ["dui/first-offense-penalty", "dui/first-offense-fine"],
  "criminal-defense": ["criminal-defense/offense-maximums"],
  bankruptcy: ["bankruptcy/filing-fee-chapter-7"],
  immigration: ["immigration/uscis-fee-n400"],
};

/** Columns of a matter's table of states. */
export const TABLE_LABELS: Readonly<Record<string, string>> = {
  "divorce/filing-fee": "Court filing fee",
  "divorce/waiting-period": "Waiting period",
  "dui/first-offense-penalty": "First-offense penalty",
  "dui/license-suspension": "License suspension",
  "criminal-defense/offense-maximums": "Longest sentences and highest fines",
  "personal-injury/time-limit": "Time limit to file",
  "personal-injury/court-filing-fee": "Court filing fee",
  "bankruptcy/homestead-exemption": "Home exemption",
  "bankruptcy/vehicle-exemption": "Car exemption",
  "real-estate/transfer-tax": "Transfer tax",
  "estate-planning/small-estate-limit": "Small estate limit",
};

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
  divorce: "Court filing fee and waiting period for a divorce",
  dui: "First DUI offense penalty and license suspension",
  "criminal-defense": "Longest sentences and highest fines",
  "personal-injury": "Time limit and court fee for an injury claim",
  bankruptcy: "Home and car exemptions in bankruptcy",
  "real-estate": "Transfer tax on a home sale",
  "estate-planning": "Small estate limit",
};

export function categoryDescription(categorySlug: string): string {
  const subject = TABLE_SUBJECT[categorySlug];
  if (!subject) return "Government fees for immigration forms from the official pages, and what an hour of a lawyer costs on average.";
  return fitDescription([
    `${subject}, listed for all 50 states and DC. Figures come from official pages, each with its source.`,
    `${subject} for all 50 states and DC, with official sources.`,
  ]);
}
