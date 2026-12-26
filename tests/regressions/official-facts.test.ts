import { readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import evidence from "../../docs/verification/state-facts-2026-12.json";
import policy from "@/data/index-policy.json";
import { STATES } from "@/lib/constants/states";
import { GUIDE_FACTS, MATTER_FACT_GROUPS, MATTER_TABLE_FACTS, PAYING_LESS, STATE_FACT_GROUPS } from "@/lib/constants/fact-groups";
import { INDEXED_PAGES } from "@/lib/index-policy";
import { findAllFacts, type OfficialFact } from "@/lib/repositories/official-facts-repository";
import { factsByState, filingFees, getFacts, guideFactGroup, matterFactGroups } from "@/lib/services/official-facts-service";
import { getLawyerRate, NATIONAL_LAWYER_RATE } from "@/lib/services/lawyer-rate-service";
import { hoursInQuote, timeCost } from "@/lib/utils/time-cost";

const facts = findAllFacts();
const keyOf = (fact: OfficialFact) => `${fact.state}/${fact.matter}/${fact.id}${fact.place ? ` (${fact.place})` : ""}`;
const quotesOf = new Map((evidence as { key: string; quotes: string[] }[]).map((entry) => [entry.key, entry.quotes.join(" ")]));
// Divorce filing fees and residency rules keep their own quotes in divorce-court-facts.json.
const read = facts.filter((fact) => !["filing-fee", "residency"].includes(fact.id));

describe("official facts", () => {
  it("names one state or US, a source on https and a day read for each", () => {
    const codes = new Set(["US", ...STATES.map((state) => state.code)]);
    const bad = facts.filter(
      (fact) =>
        !codes.has(fact.state) ||
        !/^\d{4}-\d{2}-\d{2}$/.test(fact.checkedOn) ||
        fact.sources.length === 0 ||
        fact.sources.some((source) => !source.url.startsWith("https://") || !source.label) ||
        !/[.)"]$/.test(fact.summary) ||
        /[—–]/.test(fact.summary),
    );
    expect(facts.length).toBeGreaterThan(700);
    expect(bad.map(keyOf)).toEqual([]);
  });

  it("is listed once and has its quote on file", () => {
    const keys = read.map(keyOf);
    expect(keys.filter((key, index) => keys.indexOf(key) !== index)).toEqual([]);
    expect(keys.filter((key) => !quotesOf.get(key))).toEqual([]);
  });

  it("is used by a page", () => {
    const shown = new Set(
      [...Object.values(MATTER_FACT_GROUPS).flat(), PAYING_LESS, GUIDE_FACTS, ...STATE_FACT_GROUPS].flatMap((group) => group.facts),
    );
    const kinds = new Set(facts.map((fact) => `${fact.matter}/${fact.id}`));
    expect([...kinds].filter((kind) => !shown.has(kind as never))).toEqual([]);
    expect([...shown, ...Object.values(MATTER_TABLE_FACTS).flat()].filter((kind) => !kinds.has(kind))).toEqual([]);
  });

  it("gives the fee guide what the federal government pays and accepts for an hour", () => {
    expect(guideFactGroup().facts.map((fact) => fact.amount)).toEqual(["$177 an hour", "$540 to $933 an hour"]);
  });

  it("shows a federal figure in every state and a state's own figure only there", () => {
    expect(getFacts("TX", "bankruptcy/filing-fee-chapter-7")[0]).toMatchObject({ state: "US", amount: "$338" });
    expect(getFacts("GA", "divorce/filing-fee").every((fact) => fact.state === "GA")).toBe(true);
    expect([...factsByState("bankruptcy/filing-fee-chapter-7").keys()]).toEqual([]);
  });

  it("leaves the shorter DUI fine out where the full penalty stands", () => {
    const shown = matterFactGroups("GA", "Georgia", "dui").flatMap((group) => group.facts.map((fact) => fact.id));
    expect(shown).toContain("first-offense-penalty");
    expect(shown).not.toContain("first-offense-fine");
  });

  it("adds only a filing fee that is one plain amount", () => {
    expect(filingFees("CO", "divorce").map((fee) => fee.amount)).toEqual([260]);
    expect(filingFees("CA", "divorce")).toEqual([]);
    expect(filingFees("TX", "bankruptcy").map((fee) => fee.amount)).toEqual([338, 313]);
    expect(filingFees("NJ", "immigration").map((fee) => fee.amount)).toEqual([675, 1440, 760]);
    expect(filingFees("TX", "dui")).toEqual([]);
  });
});

describe("pages offered to search engines", () => {
  it("are the ones the policy keeps: none is lost for want of an own figure", () => {
    expect(INDEXED_PAGES.map((page) => page.path).sort()).toEqual([...policy.keep, ...policy.exceptions].sort());
  });
});

describe("average lawyer rates", () => {
  it("cover every state and never reach the browser", () => {
    expect(STATES.filter((state) => !getLawyerRate(state.code)).map((state) => state.code)).toEqual([]);
    expect(NATIONAL_LAWYER_RATE).toBe(362);
    const files = (dir: string): string[] =>
      readdirSync(dir).flatMap((name) => {
        const path = join(dir, name);
        return statSync(path).isDirectory() ? files(path) : /\.tsx?$/.test(name) ? [path] : [];
      });
    const browserFiles = files("src").filter((path) => /^["']use client["']/.test(readFileSync(path, "utf8").trimStart()));
    const leaks = browserFiles.filter((path) =>
      /lawyer-rate-(?:service|repository)|official-facts-(?:service|repository)|lawyer-rates\.json|state-facts\.json/.test(
        readFileSync(path, "utf8").replace(/import type [^;]*;/g, ""),
      ),
    );
    expect(leaks).toEqual([]);
  });
});

describe("hours times rate", () => {
  it("keeps cents out of the way and adds the fee once", () => {
    expect(timeCost(10, 349, 260)).toEqual({ lawyer: 3490, fee: 260, total: 3750 });
    expect(timeCost(2.5, 333.33)).toEqual({ lawyer: 833.33, fee: 0, total: 833.33 });
    expect(hoursInQuote(3500, 391)).toBe(9);
  });
});
