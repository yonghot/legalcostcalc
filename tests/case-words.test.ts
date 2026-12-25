import { readFileSync, readdirSync } from "node:fs";
import { describe, expect, it } from "vitest";
import rows from "@/data/seed/costs.json";
import { CATEGORIES } from "@/lib/constants/categories";
import { CASE_NOTES, CASE_WORDS } from "@/lib/constants/case-words";

// Left: words shown to the visitor. Right: the fee line of costs.json that they stand for.
const FEE_LINE: Record<string, string[]> = {
  filing: ["Court filing fee", "Document filing fee"],
  "filing fee": ["Court filing fee", "Chapter 7 filing fee", "Chapter 13 filing fee"],
  service: ["Service of process"],
  "document preparation": ["Document preparation"],
  mediation: ["Mediation fees"],
  "parenting class": ["Parenting class"],
  discovery: ["Discovery costs"],
  experts: ["Expert witness fees"],
  depositions: ["Deposition costs"],
  "guardian ad litem": ["Guardian ad litem"],
  "dmv hearing": ["DMV hearing fee"],
  "education program": ["Alcohol education program"],
  reinstatement: ["License reinstatement fee"],
  device: ["Ignition interlock device"],
  "expert witness": ["Expert witness fee"],
  reconstruction: ["Accident reconstruction"],
  "re-analysis": ["Blood test re-analysis"],
  treatment: ["Alcohol treatment program"],
  "medical records": ["Medical records fee"],
  "police report": ["Police report fee"],
  "expert opinion": ["Expert medical opinion"],
  "life care planner": ["Life care planner"],
  economist: ["Economist testimony"],
  "two courses": ["Credit counseling course", "Debtor education course"],
  "credit report": ["Credit report fee"],
  "trustee fees": ["Trustee fees"],
  valuation: ["Business valuation"],
  "tax preparation": ["Tax preparation"],
  appraisal: ["Real property appraisal", "Asset appraisal"],
  "title search": ["Title search fee"],
  recording: ["Recording fees"],
  insurance: ["Title insurance"],
  survey: ["Survey fee"],
  "environmental assessment": ["Environmental assessment"],
  "zoning review": ["Zoning review"],
  "lien search": ["Lien search"],
  "escrow fees": ["Escrow fees"],
  notary: ["Notarization fees"],
  witnesses: ["Witness fees"],
  "trust registration": ["Trust registration fee"],
  "asset retitling": ["Asset retitling assistance"],
  "probate filing": ["Probate filing fee"],
  "tax planning": ["Tax planning consultation"],
  "bail bond": ["Bail bond fee"],
  "probation fees": ["Probation fees"],
  investigation: ["Investigation costs"],
  "forensic analysis": ["Forensic analysis"],
  "jury consultant": ["Jury consultant"],
  appeal: ["Appeal filing fee"],
  "uscis fee": ["USCIS filing fee"],
  "medical exam": ["Medical exam"],
  photos: ["Passport photos"],
  translation: ["Document translation"],
  "certified copies": ["Certified document copies"],
  "travel document": ["Travel document / advance parole"],
  "country research": ["Country conditions research"],
};
const TIERS = ["simple", "moderate", "complex"] as const;
const items = (text: string) =>
  text.replace(/^Adds /, "").split(", ").map((item) => item.replace(/^(a|an|the) /, "").toLowerCase());
const feesOf = (category: string, tier: string) =>
  rows.filter((r) => r.category === category && r.complexity === tier).map((r) => r.common_fees as string[]);
const has = (fees: string[], item: string) => (FEE_LINE[item] ?? []).some((line) => fees.some((fee) => fee.startsWith(line)));

describe("K60: the words of the case chooser say only what the cost data of that tier lists", () => {
  it("covers every matter and every tier", () => {
    expect(Object.keys(CASE_WORDS).sort()).toEqual(CATEGORIES.map((c) => c.slug).sort());
  });

  it("leaves the choice of a bankruptcy chapter to a lawyer", () => {
    expect(CASE_NOTES.bankruptcy).toBe("Which chapter fits you is a legal question. This page only shows what each one costs.");
  });

  it("no file of the site tells visitors which case they have", () => {
    const files = readdirSync("src", { recursive: true, encoding: "utf8" }).filter((file) => /\.tsx?$/.test(file));
    expect(files.length).toBeGreaterThan(100);
    const judges = /\byour (?:case|matter|divorce|claim) (?:is|looks|seems|appears|falls|counts)\b|\byou have an? (?:simple|moderate|complex)\b/i;
    expect(files.filter((file) => judges.test(readFileSync(`src/${file}`, "utf8")))).toEqual([]);
    expect("Your case is moderate.").toMatch(judges);
  });

  it.each(CATEGORIES.flatMap((c) => TIERS.map((tier) => [c.slug, tier] as const)))("%s, %s", (category, tier) => {
    const words = CASE_WORDS[category]![tier];
    const listed = feesOf(category, tier);
    expect(listed).toHaveLength(51);
    for (const item of items(words.includes)) {
      expect(FEE_LINE, `no fee line is named for "${item}"`).toHaveProperty([item]);
      for (const fees of listed) expect(has(fees, item), `${item} in ${fees.join("; ")}`).toBe(true);
      if (words.includes.startsWith("Adds ")) {
        const lower = feesOf(category, TIERS[TIERS.indexOf(tier) - 1]!);
        for (const fees of lower) expect(has(fees, item), `${item} is already in the lower tier`).toBe(false);
      }
    }
  });
});
