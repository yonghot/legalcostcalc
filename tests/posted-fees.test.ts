/** The flat fees law firms post (K56): every figure on the site worked out again from the prices read. */
import { describe, expect, it } from "vitest";
import rules from "../docs/verification/posted-fees-2027-01.json";
import { renderPage } from "./regressions/helpers/render";
import HubPage from "@/app/category/[category]/page";
import { priceLines } from "@/components/seo/posted-prices";
import site from "@/data/posted-fees.json";
import { exampleAnswer, papersOf } from "@/lib/calculator-answer";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { firstDuiFines } from "@/lib/seo/hub-figures";
import { ESTATE_FEE_VERB } from "@/lib/seo/pair-text";
import { costPair } from "@/lib/services/cost-pair-service";
import { agreedDivorceCost, chapter13Cost, chapter7Cost } from "@/lib/services/national-cost-service";
import { getFacts } from "@/lib/services/official-facts-service";
import {
  childrenStep,
  coupleStep,
  duiTerms,
  MAX_STATE_SHARE,
  MIN_FIRMS,
  MIN_STATES,
  notCounted,
  postedFees,
  trustCoupleStep,
  trustHolds,
  willCoupleStep,
} from "@/lib/services/posted-fees-service";
import type { PostedKind } from "@/lib/types/posted-fees";

/** The lowest line, its span and the open line on top of each chart. */
const CHARTS = { ch7: [3000, 500], ch13: [6000, 500], "divorce-uncontested": [3000, 500], "divorce-uncontested-kids": [3000, 500], "dui-first": [5000, 1000], will: [1000, 250], "will-package": [2000, 500], trust: [4000, 500] } as const;
const KINDS: readonly PostedKind[] = [...(Object.keys(CHARTS) as (keyof typeof CHARTS)[]), "will-package-couple", "trust-couple"];
const FILED = /^(?:ch|divorce)/;
const OWN_KEYS: Readonly<Record<string, readonly string[]>> = { "dui-first": ["trial", "licenseHearing"], trust: ["will", "powers", "deed"] };
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const quantile = (sorted: number[], part: number) => {
  const place = (sorted.length - 1) * part;
  const [below, above] = [sorted[Math.floor(place)]!, sorted[Math.ceil(place)]!];
  return Math.round(below + (above - below) * (place % 1));
};
const perFirm = (kind: PostedKind) => {
  const rows = site.prices.filter((p) => p.kind === kind && p.form !== "from" && (p.courtFee === "not included" || !FILED.test(kind)));
  const firms = [...new Set(rows.map((p) => p.firm))];
  const prices = firms.map((firm) => mean(rows.filter((p) => p.firm === firm).map((p) => (p.low + p.high) / 2)));
  return { rows, firms, prices: prices.sort((a, b) => a - b) };
};

describe("the survey file", () => {
  it("holds the prices the rules file counts, and of a firm only its number", () => {
    expect(site.prices.length).toBe(rules.counts.kept);
    expect(new Set(site.prices.map((p) => p.firm)).size).toBe(rules.counts.firms);
    expect(site.readOn).toEqual(rules.readOn);
    for (const price of site.prices) {
      const own = Object.keys(price).filter((key) => !["kind", "firm", "state", "form", "low", "high", "courtFee"].includes(key));
      expect(own, price.kind).toEqual(OWN_KEYS[price.kind] ?? []);
      expect(Number.isInteger(price.firm)).toBe(true);
      expect(price.low).toBeLessThanOrEqual(price.high);
      if (price.form === "range") expect(price.high).toBeLessThanOrEqual(price.low * 3);
    }
    expect(Object.keys(rules)).toEqual(["what", "readOn", "rules", "decidedAfterAFirstLook", "counts"]);
  });
});

describe("the figures worked out from it", () => {
  it.each(KINDS)("%s: enough firms and states, one price a firm, the quarters of the sorted list", (kind) => {
    const { rows, firms, prices } = perFirm(kind);
    const posted = postedFees(kind)!;
    expect(firms.length).toBeGreaterThanOrEqual(MIN_FIRMS);
    const states = [...new Set(rows.map((p) => p.state))];
    expect(states.length).toBeGreaterThanOrEqual(MIN_STATES);
    for (const state of states) {
      const inState = new Set(rows.filter((p) => p.state === state).map((p) => p.firm)).size;
      expect(inState / firms.length, state).toBeLessThanOrEqual(MAX_STATE_SHARE);
    }
    expect([posted.firms, posted.states]).toEqual([firms.length, states.length]);
    expect(posted.prices).toEqual(prices);
    expect([posted.low, posted.middle, posted.high]).toEqual([0.25, 0.5, 0.75].map((part) => quantile(prices, part)));
  });

  it("every price read is counted or named as not counted", () => {
    for (const kind of KINDS) {
      const { from, withCourtFee, notSaid } = notCounted(kind);
      const firms = new Set(site.prices.filter((p) => p.kind === kind).map((p) => p.firm)).size;
      expect(postedFees(kind)!.firms + from + withCourtFee + notSaid, kind).toBeGreaterThanOrEqual(firms);
    }
  });

  it("the steps compare a firm with itself only", () => {
    for (const [step, plain, more] of [
      [coupleStep(), "ch7", "ch7-couple"],
      [childrenStep(), "divorce-uncontested", "divorce-uncontested-kids"],
      [willCoupleStep(), "will-package", "will-package-couple"],
      [trustCoupleStep(), "trust", "trust-couple"],
    ] as const) {
      const has = (kind: string) => new Set(site.prices.filter((p) => p.kind === kind && p.form !== "from").map((p) => p.firm));
      const both = [...has(plain)].filter((firm) => has(more).has(firm));
      expect(step.firms).toBeGreaterThanOrEqual(MIN_FIRMS);
      expect(step.firms).toBeLessThanOrEqual(both.length);
      expect(step.same).toBeLessThan(step.firms);
      expect(step.least).toBeLessThanOrEqual(step.most);
    }
  });

  it("the charts hold every firm once", () => {
    for (const [kind, [top, span]] of Object.entries(CHARTS)) {
      const posted = postedFees(kind as PostedKind)!;
      expect(priceLines(posted, top, span).flatMap((line) => line.prices), kind).toEqual(posted.prices);
    }
  });

  it("what is in the price of a first DUI or a living trust is counted over the same firms", () => {
    const dui = duiTerms();
    expect(dui.firms).toBe(postedFees("dui-first")!.firms);
    expect(dui.trialExtra + dui.trialIncluded + dui.trialNotSaid).toBe(dui.firms);
    expect(dui.licenseHearing).toBeLessThan(dui.firms);
    const trust = trustHolds();
    expect(trust.firms).toBe(postedFees("trust")!.firms);
    for (const held of [trust.will, trust.powers, trust.deed]) expect(held).toBeLessThan(trust.firms);
  });

  it("the top fine for a first DUI is the one most places name, and D.C. is among the places read", () => {
    const named = (code: string) => getFacts(code, "dui/first-offense-penalty")[0]?.amount ?? getFacts(code, "dui/first-offense-fine")[0]?.amount ?? "";
    const fines = firstDuiFines();
    expect(named("DC")).toMatch(/\$\d/);
    expect(fines.read).toBe(STATES.filter(({ code }) => /\$\d/.test(named(code))).length);
    expect(fines.atMiddle).toBeGreaterThan(fines.read / 3);
    expect([fines.low, fines.middle, fines.high]).toEqual([300, 1000, 25000]);
  });
});

describe("the calculator on them", () => {
  it("asks which papers on an estate page only, and its example follows the choice", () => {
    for (const { slug } of CATEGORIES) expect(papersOf(costPair(slug, "MD")).length, slug).toBe(slug === "estate-planning" ? 3 : 0);
    const pair = costPair("estate-planning", "MD");
    for (const [filing, kind] of [["", "will-package"], ["will", "will"], ["trust", "trust"]] as const) {
      const example = exampleAnswer(pair, filing)!;
      expect([example.mode, example.quote, example.posted!.kind]).toEqual(["quote", postedFees(kind)!.middle, kind]);
    }
  });
});

describe("the hubs that show them", () => {
  const plain = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<!-- -->/g, "").replace(/<[^>]+>/g, " ").replace(/&#x27;/g, "'").replace(/\s+/g, " ");

  it("say the total, its two parts, how many firms in how many states, the days read and that such firms may not be typical", async () => {
    for (const [category, costs, kinds] of [
      ["bankruptcy", [chapter7Cost(), chapter13Cost()], ["ch7", "ch13"]],
      ["divorce", [agreedDivorceCost()], ["divorce-uncontested", "divorce-uncontested-kids"]],
    ] as const) {
      const html = await renderPage(HubPage, { category });
      const text = plain(html);
      for (const { court, posted, total } of costs) {
        expect(total).toBe(court + posted.middle);
        for (const amount of [court, posted.middle, total]) expect(text, category).toContain(`$${amount.toLocaleString("en-US")}`);
      }
      for (const kind of kinds) {
        const { firms, states } = postedFees(kind)!;
        expect(text, kind).toContain(`${firms} firms in ${states} states`);
      }
      expect(text).toContain("Firms that post their prices may not be typical of all firms.");
      expect(text).toContain(`read ${postedFees("ch7")!.read.replace(/\s/g, " ")}`);
      expect(text).not.toMatch(/national average|\btypical (?:cost|price|fee)\b/i);
    }
  });

  it("without a court fee: each middle price stands with its firms, and no court fee is spoken of in the chart", async () => {
    for (const [category, kinds] of [
      ["dui", ["dui-first"]],
      ["estate-planning", ["will", "will-package", "will-package-couple", "trust", "trust-couple"]],
    ] as const) {
      const html = await renderPage(HubPage, { category });
      const text = plain(html);
      for (const kind of kinds) {
        const { firms, states, low, middle, high } = postedFees(kind)!;
        for (const amount of [low, middle, high]) expect(text, kind).toContain(`$${amount.toLocaleString("en-US")}`);
        expect(text, kind).toContain(`${firms} firms in ${states} states`);
      }
      expect(text).toContain("Firms that post their prices may not be typical of all firms.");
      expect(plain(html.slice(html.indexOf('id="posted-prices"'), html.indexOf('id="how-costs-work"')))).not.toMatch(/court's fee/);
      expect(text).not.toMatch(/national average|\btypical (?:cost|price|fee)\b/i);
    }
  });

  it("name the probate fee of every state whose law sets one, with the way to its source", async () => {
    const html = await renderPage(HubPage, { category: "estate-planning" });
    const part = html.slice(html.indexOf('id="probate-fees"'), html.indexOf('id="how-costs-work"'));
    const codes = Object.keys(ESTATE_FEE_VERB);
    expect(codes.length).toBe(4);
    for (const code of codes) {
      const { slug } = STATES.find((state) => state.code === code)!;
      expect(part).toContain(`href="/${slug}#home-and-estate"`);
      expect(part).toContain(getFacts(code, "estate-planning/probate-fee")[0]!.amount!.split(" ")[0]);
    }
  });
});
