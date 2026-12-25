import type { Complexity } from "@/lib/types";

export interface CaseWords {
  title: string;
  includes: string;
}

export const TIER_NAMES: Record<Complexity, string> = { simple: "Simple", moderate: "Moderate", complex: "Complex" };

/** Shown right under the chooser where picking a row would otherwise read as a legal decision. */
export const CASE_NOTES: Partial<Record<string, string>> = {
  bankruptcy: "Which chapter fits you is a legal question. This page only shows what each one costs.",
};

export const CASE_WORDS: Record<string, Record<Complexity, CaseWords>> = {
  divorce: {
    simple: { title: "Both spouses agree", includes: "Filing, service, document preparation" },
    moderate: { title: "Some terms to settle", includes: "Adds mediation, a parenting class, discovery" },
    complex: { title: "Contested in court", includes: "Adds experts, depositions, a guardian ad litem" },
  },
  dui: {
    simple: { title: "License hearing and a class", includes: "DMV hearing, education program, reinstatement" },
    moderate: { title: "Interlock device and an expert", includes: "Adds the device, an expert witness" },
    complex: { title: "Accident or disputed blood test", includes: "Adds reconstruction, re-analysis, treatment" },
  },
  "personal-injury": {
    simple: { title: "Records and a police report", includes: "Filing fee, medical records, police report" },
    moderate: { title: "A medical opinion is needed", includes: "Adds an expert opinion, depositions" },
    complex: { title: "Experts testify", includes: "Adds reconstruction, a life care planner, an economist" },
  },
  bankruptcy: {
    simple: { title: "Chapter 7", includes: "Filing fee, two courses, credit report" },
    moderate: { title: "Chapter 13", includes: "Filing fee, two courses, trustee fees" },
    complex: { title: "Chapter 13 with business assets", includes: "Adds a valuation, tax preparation, an appraisal" },
  },
  "real-estate": {
    simple: { title: "Title search and recording", includes: "Title search, recording, document preparation" },
    moderate: { title: "Title insurance and a survey", includes: "Adds insurance, a survey, an environmental assessment" },
    complex: { title: "Zoning, liens or escrow", includes: "Adds zoning review, a lien search, escrow fees" },
  },
  "estate-planning": {
    simple: { title: "A will", includes: "Notary, filing, witnesses" },
    moderate: { title: "A trust", includes: "Adds trust registration, asset retitling" },
    complex: { title: "Probate or a business", includes: "Adds probate filing, an appraisal, tax planning" },
  },
  "criminal-defense": {
    simple: { title: "Without experts or an investigator", includes: "Filing fee, bail bond, probation fees" },
    moderate: { title: "With an investigator and an expert", includes: "Adds investigation, discovery, an expert witness" },
    complex: { title: "With forensic or jury experts", includes: "Adds forensic analysis, a jury consultant, an appeal" },
  },
  immigration: {
    simple: { title: "One USCIS form and a medical exam", includes: "USCIS fee, medical exam, photos, translation" },
    moderate: { title: "The form and travel papers", includes: "Adds certified copies, a travel document" },
    complex: { title: "An appeal or a bond hearing", includes: "Adds an expert witness, country research" },
  },
};
