/** The flat fees law firms post (K56): every figure on the site worked out again from the prices read. */
import { describe, expect, it } from "vitest";
import rules from "../docs/verification/posted-fees-2027-01.json";
import { renderPage } from "./regressions/helpers/render";
import HubPage from "@/app/category/[category]/page";
import { priceLines } from "@/components/seo/posted-prices";
import site from "@/data/posted-fees.json";
import { agreedDivorceCost, chapter13Cost, chapter7Cost } from "@/lib/services/national-cost-service";
import { childrenStep, coupleStep, MAX_STATE_SHARE, MIN_FIRMS, MIN_STATES, notCounted, postedFees } from "@/lib/services/posted-fees-service";
import type { PostedKind } from "@/lib/types/posted-fees";

const KINDS: readonly PostedKind[] = ["ch7", "ch13", "divorce-uncontested", "divorce-uncontested-kids"];
const mean = (values: number[]) => values.reduce((sum, value) => sum + value, 0) / values.length;
const quantile = (sorted: number[], part: number) => {
  const place = (sorted.length - 1) * part;
  const [below, above] = [sorted[Math.floor(place)]!, sorted[Math.ceil(place)]!];
  return Math.round(below + (above - below) * (place % 1));
};
const perFirm = (kind: PostedKind) => {
  const rows = site.prices.filter((p) => p.kind === kind && p.form !== "from" && p.courtFee === "not included");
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
      expect(Object.keys(price)).toEqual(["kind", "firm", "state", "form", "low", "high", "courtFee"]);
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
    for (const [step, plain, more] of [[coupleStep(), "ch7", "ch7-couple"], [childrenStep(), "divorce-uncontested", "divorce-uncontested-kids"]] as const) {
      const has = (kind: string) => new Set(site.prices.filter((p) => p.kind === kind && p.form !== "from").map((p) => p.firm));
      const both = [...has(plain)].filter((firm) => has(more).has(firm));
      expect(step.firms).toBeGreaterThanOrEqual(MIN_FIRMS);
      expect(step.firms).toBeLessThanOrEqual(both.length);
      expect(step.same).toBeLessThan(step.firms);
      expect(step.least).toBeLessThanOrEqual(step.most);
    }
  });

  it("the charts hold every firm once", () => {
    for (const [kind, top] of [["ch7", 3000], ["ch13", 6000], ["divorce-uncontested", 3000], ["divorce-uncontested-kids", 3000]] as const) {
      const posted = postedFees(kind)!;
      expect(priceLines(posted, top).flatMap((line) => line.prices)).toEqual(posted.prices);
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
      expect(text).toContain(`read ${postedFees("ch7")!.read}`);
      expect(text).not.toMatch(/national average|\btypical (?:cost|price|fee)\b/i);
    }
  });
});
