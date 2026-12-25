import type { Complexity } from "@/lib/types";

export interface CaseWords {
  title: string;
  /** How the case follows an amount in a sentence: "$1,650 for Chapter 7". */
  phrase: string;
  /** What the case is, before the list of what it includes. */
  kind?: string;
  includes: string;
}

export const TIER_NAMES: Record<Complexity, string> = { simple: "Simple", moderate: "Moderate", complex: "Complex" };

/** Shown right under the chooser where picking a row would otherwise read as a legal decision. */
export const CASE_NOTES: Partial<Record<string, string>> = {
  bankruptcy: "Which chapter fits you is a legal question. This page only shows what each one costs.",
  dui: "Each choice is a set of items we priced. None of them means a plea, a trial, or a first or later offense, and this page cannot tell you whether an interlock device will be required.",
};

export const casePhrase = (category: string, tier: Complexity): string =>
  CASE_WORDS[category]?.[tier].phrase ?? `for a ${tier} case`;

/** "$1,650 for Chapter 7, $4,400 for Chapter 13, and $6,200 for Chapter 13 with business assets" */
export const perCase = (category: string, values: Readonly<Record<Complexity, string | number>>): string => {
  const say = (tier: Complexity) => `${values[tier]} ${casePhrase(category, tier)}`;
  return `${say("simple")}, ${say("moderate")}, and ${say("complex")}`;
};

/** What the tier words stand for, where a table or a text has to use them. */
export const tierKey = (category: string): string => {
  const { simple, moderate, complex } = CASE_WORDS[category]!;
  return `simple is “${simple.title}”, moderate is “${moderate.title}” and complex is “${complex.title}”.`;
};

export const CASE_WORDS: Record<string, Record<Complexity, CaseWords>> = {
  divorce: {
    simple: { title: "Both spouses agree", phrase: "where both spouses agree", includes: "Filing, service, document preparation" },
    moderate: { title: "Some terms to settle", phrase: "with some terms to settle", includes: "Adds mediation, a parenting class, discovery" },
    complex: { title: "Contested in court", phrase: "when contested in court", includes: "Adds experts, depositions, a guardian ad litem" },
  },
  dui: {
    simple: { title: "License hearing and a class", phrase: "with a license hearing and a class", includes: "DMV hearing, education program, reinstatement" },
    moderate: { title: "Interlock device and an expert", phrase: "with an interlock device and an expert", includes: "Adds the device, an expert witness" },
    complex: { title: "Accident or disputed blood test", phrase: "with an accident or disputed blood test", includes: "Adds reconstruction, re-analysis, treatment" },
  },
  "personal-injury": {
    simple: { title: "Records and a police report", phrase: "with records and a police report", includes: "Filing fee, medical records, police report" },
    moderate: { title: "A medical opinion is needed", phrase: "where a medical opinion is needed", includes: "Adds an expert opinion, depositions" },
    complex: { title: "Experts testify", phrase: "where experts testify", includes: "Adds reconstruction, a life care planner, an economist" },
  },
  bankruptcy: {
    simple: {
      title: "Chapter 7",
      phrase: "for Chapter 7",
      kind: "Liquidation, no repayment period",
      includes: "Filing fee, two courses, credit report",
    },
    moderate: {
      title: "Chapter 13",
      phrase: "for Chapter 13",
      kind: "Repayment plan over 3-5 years",
      includes: "Filing fee, two courses, trustee fees",
    },
    complex: {
      title: "Chapter 13 with business assets",
      phrase: "for Chapter 13 with business assets",
      kind: "Repayment plan over 3-5 years",
      includes: "Adds a valuation, tax preparation, an appraisal",
    },
  },
  "real-estate": {
    simple: { title: "Title search and recording", phrase: "for a closing with title search and recording", includes: "Title search, recording, document preparation" },
    moderate: { title: "Title insurance and a survey", phrase: "for a closing with title insurance and a survey", includes: "Adds insurance, a survey, an environmental assessment" },
    complex: { title: "Zoning, liens or escrow", phrase: "for a closing with zoning, liens or escrow", includes: "Adds zoning review, a lien search, escrow fees" },
  },
  "estate-planning": {
    simple: { title: "A will", phrase: "for a will", includes: "Notary, filing, witnesses" },
    moderate: { title: "A trust", phrase: "for a trust", includes: "Adds trust registration, asset retitling" },
    complex: { title: "Probate or a business", phrase: "for probate or a business", includes: "Adds probate filing, an appraisal, tax planning" },
  },
  "criminal-defense": {
    simple: { title: "Without experts or an investigator", phrase: "without experts or an investigator", includes: "Filing fee, bail bond, probation fees" },
    moderate: { title: "With an investigator and an expert", phrase: "with an investigator and an expert", includes: "Adds investigation, discovery, an expert witness" },
    complex: { title: "With forensic or jury experts", phrase: "with forensic or jury experts", includes: "Adds forensic analysis, a jury consultant, an appeal" },
  },
  immigration: {
    simple: { title: "One USCIS form and a medical exam", phrase: "for one USCIS form and a medical exam", includes: "USCIS fee, medical exam, photos, translation" },
    moderate: { title: "The form and travel papers", phrase: "for the form and travel papers", includes: "Adds certified copies, a travel document" },
    complex: { title: "An appeal or a bond hearing", phrase: "for an appeal or a bond hearing", includes: "Adds an expert witness, country research" },
  },
};
