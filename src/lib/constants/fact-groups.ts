import type { FactKey } from "@/lib/repositories/official-facts-repository";

export interface FactGroupInfo {
  /** Section id on the page and name in the visit events. */
  id: string;
  /** {state} is replaced by the state's name. */
  heading: string;
  /** Takes the place of the heading where this is the only fact found. */
  only?: { id: string; heading: string };
  facts: readonly FactKey[];
}

const PUBLIC_DEFENDER: readonly FactKey[] = [
  "criminal-defense/public-defender-fee",
  "criminal-defense/appointed-counsel-repayment",
];

/** Shown on every state and matter page, after the matter's own figures. */
export const PAYING_LESS: FactGroupInfo = {
  id: "paying-less",
  heading: "Help with the cost in {state}",
  facts: ["all/fee-waiver", "courts/self-help", "all/lawyer-referral", "fees/fee-dispute-program"],
};

export const MATTER_FACT_GROUPS: Readonly<Record<string, readonly FactGroupInfo[]>> = {
  divorce: [
    { id: "court-fees", heading: "What the court charges in {state}", facts: ["divorce/filing-fee", "divorce/other-court-fees"] },
    { id: "fee-waiver", heading: "If the court fee is too much", facts: ["divorce/court-fee-waiver"] },
    { id: "time-rules", heading: "When a divorce can be filed and finished in {state}", facts: ["divorce/residency", "divorce/waiting-period"] },
  ],
  dui: [
    {
      id: "penalties",
      heading: "What a first conviction can bring in {state}",
      facts: ["dui/first-offense-penalty", "dui/first-offense-fine", "dui/surcharge", "dui/required-program-fee"],
    },
    {
      id: "license",
      heading: "Losing and getting back the license",
      facts: ["dui/license-suspension", "dui/license-reinstatement-fee", "dui/ignition-interlock"],
    },
    { id: "public-defender", heading: "If a lawyer is out of reach", facts: PUBLIC_DEFENDER },
  ],
  "criminal-defense": [
    { id: "penalties", heading: "The longest sentences and highest fines in {state}", facts: ["criminal-defense/offense-maximums"] },
    { id: "public-defender", heading: "What a public defender costs", facts: PUBLIC_DEFENDER },
    { id: "other-charges", heading: "Bail and clearing a record", facts: ["criminal-defense/bail-bond-premium", "criminal-defense/record-clearing-fee"] },
  ],
  "personal-injury": [
    { id: "fee-limits", heading: "Limits on the lawyer's share in {state}", facts: ["fees/contingency-limit"] },
    {
      id: "suing",
      heading: "Going to court in {state}",
      facts: ["personal-injury/court-filing-fee", "personal-injury/time-limit", "personal-injury/shared-fault", "small-claims/claim-limit"],
    },
  ],
  bankruptcy: [
    { id: "court-fees", heading: "What the court charges", facts: ["bankruptcy/filing-fee-chapter-7", "bankruptcy/filing-fee-chapter-13"] },
    { id: "chapter-7-lawyer-fee", heading: "What the court says about a Chapter 7 lawyer's fee in {state}", facts: ["bankruptcy/chapter-7-lawyer-fee"] },
    { id: "lawyer-fee", heading: "What the court says about a Chapter 13 lawyer's fee in {state}", facts: ["bankruptcy/chapter-13-lawyer-fee"] },
    {
      id: "keep",
      heading: "What a person filing in {state} can keep",
      only: { id: "homestead-exemption", heading: "The home equity a person filing in {state} can keep" },
      facts: ["bankruptcy/homestead-exemption", "bankruptcy/vehicle-exemption", "bankruptcy/federal-exemptions"],
    },
    { id: "who-can-file", heading: "Who can file Chapter 13", facts: ["bankruptcy/chapter-13-eligibility"] },
    { id: "courts", heading: "Where the bankruptcy courts are", facts: ["bankruptcy/courts"] },
  ],
  "real-estate": [
    { id: "taxes-and-fees", heading: "What the state and county charge in {state}", facts: ["real-estate/transfer-tax", "real-estate/deed-recording-fee"] },
    { id: "lawyer-needed", heading: "Whether a lawyer has to take part", facts: ["real-estate/closing-attorney"] },
  ],
  "estate-planning": [
    { id: "small-estates", heading: "When an estate can skip full probate in {state}", facts: ["estate-planning/small-estate-limit"] },
    { id: "probate-costs", heading: "What probate costs in {state}", facts: ["estate-planning/probate-fee", "estate-planning/death-tax"] },
  ],
  immigration: [
    {
      id: "government-fees",
      heading: "What the government charges",
      facts: ["immigration/uscis-fee-i130", "immigration/uscis-fee-i485", "immigration/uscis-fee-n400"],
    },
    { id: "offices", heading: "Courts and offices in {state}", facts: ["immigration/immigration-court", "immigration/uscis-office"] },
  ],
};

/** The fee guide: what the federal government itself pays or accepts for an hour. */
export const GUIDE_FACTS: FactGroupInfo = {
  id: "government-rates",
  heading: "Hourly rates the federal government uses",
  facts: ["criminal-defense/court-appointed-rate", "fees/experience-rates"],
};

/** A state's own page: the figures that do not have a matter page of their own, then the main one of each matter. */
export const STATE_FACT_GROUPS: readonly FactGroupInfo[] = [
  {
    id: "going-to-court",
    heading: "Going to court in {state}",
    facts: ["small-claims/claim-limit", "personal-injury/court-filing-fee", "personal-injury/time-limit", "personal-injury/shared-fault"],
  },
  {
    id: "lawyer-fee-limits",
    heading: "Limits on what a lawyer may charge",
    facts: ["fees/contingency-limit", "fees/workers-comp-fee-limit", "fees/fee-dispute-program"],
  },
  {
    id: "home-and-estate",
    heading: "Selling a home and settling an estate",
    facts: ["real-estate/transfer-tax", "estate-planning/small-estate-limit", "estate-planning/probate-fee"],
  },
  { id: "help", heading: "Help with the cost in {state}", facts: ["all/fee-waiver", "courts/self-help", "all/lawyer-referral"] },
];

/** The one or two figures a matter's table of states shows. */
export const MATTER_TABLE_FACTS: Readonly<Record<string, readonly FactKey[]>> = {
  divorce: ["divorce/filing-fee", "divorce/waiting-period"],
  dui: ["dui/first-offense-penalty", "dui/license-suspension"],
  "criminal-defense": ["criminal-defense/offense-maximums"],
  "personal-injury": ["personal-injury/time-limit", "personal-injury/court-filing-fee"],
  bankruptcy: ["bankruptcy/homestead-exemption", "bankruptcy/vehicle-exemption"],
  "real-estate": ["real-estate/transfer-tax"],
  "estate-planning": ["estate-planning/small-estate-limit"],
  immigration: [],
};
