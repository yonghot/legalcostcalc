import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { createElement, type ReactElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderPage } from "./helpers/render";
import MatterPage from "@/app/[state]/[slug]/page";
import GuidePage from "@/app/how-legal-fees-work/page";
import { GUIDE_SECTIONS } from "@/app/how-legal-fees-work/content";
import HomePage from "@/app/page";
import { AnswerPanel } from "@/components/calculator/answer-panel";
import { CostCalculator } from "@/components/calculator/cost-calculator";
import { SettlementEstimatorForm } from "@/components/calculator/settlement-estimator-form";
import { CompareTool } from "@/components/compare/compare-tool";
import { CATEGORIES } from "@/lib/constants/categories";
import { caseCaption, isOtherChoice } from "@/lib/case-caption";
import { clearAllCalculatorData } from "@/lib/hooks/use-calculator-persistence";
import { forgetKept, remember } from "@/lib/hooks/use-kept";
import { nextStepsFor } from "@/lib/next-steps";
import { getCostForPage } from "@/lib/services/cost-service";
import { estimateSettlementNet } from "@/lib/utils/settlement-estimator";

const text = (html: string) => html.replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
const ON_PAGE = "What makes it cost more or less";
const IN_GUIDE = "Why two similar cases can cost different amounts";

const moderate = async (category: string, state: string) =>
  (await getCostForPage(category, state)).find((c) => c.complexity === "moderate")!;

describe("an example never looks like the visitor's own answer", () => {
  const row = { category: "divorce", stateCode: "CA", complexity: "moderate" } as const;

  it("knows when the lists say something else than the row that is shown", () => {
    expect(isOtherChoice(row, row)).toBe(false);
    expect(isOtherChoice(row, { ...row, category: "", stateCode: "" })).toBe(false);
    expect(isOtherChoice(row, { ...row, category: "dui" })).toBe(true);
    expect(isOtherChoice(row, { ...row, stateCode: "TX" })).toBe(true);
    expect(isOtherChoice(row, { ...row, complexity: "simple" })).toBe(true);
  });

  it("says so above the number, and the number loses its colour", async () => {
    expect(caseCaption({ ...row, example: true, pending: true, namePlace: true })).toBe(
      "Example, not your choice: divorce in California, some terms to settle",
    );
    const cost = await moderate("divorce", "CA");
    const panel = (pending: boolean) =>
      renderToStaticMarkup(
        createElement(AnswerPanel, { cost, categoryName: "Divorce", stateName: "California", example: true, pending }),
      );
    expect(panel(false)).toMatch(/text-5xl[^"]*text-teal-700/);
    expect(panel(true)).toMatch(/text-5xl[^"]*text-slate-600/);
    expect(panel(true)).toContain("Example, not your choice: ");
  });
});

describe("K65-13: a link and Back do not lose the answer", () => {
  afterEach(() => {
    forgetKept();
    vi.unstubAllGlobals();
  });
  const shown = (element: ReactElement) => text(renderToStaticMarkup(element));
  const keepSettlement = () => {
    remember("settlement|gross", "250,000");
    remember("settlement|pct", "40");
    remember("settlement|costs", "10000");
    remember("settlement|output", estimateSettlementNet({ grossSettlement: 250_000, contingencyPct: 40, caseCosts: 10_000 }));
  };

  it("cost calculator: on the page where it was asked, and on no other", async () => {
    const example = await moderate("divorce", "CA");
    const page = (more: object = {}) =>
      shown(createElement(CostCalculator, { initialCategory: "divorce", initialState: "CA", example, ...more }));
    expect(page()).toContain("Example: ");
    const [simple] = (await getCostForPage("divorce", "CA")).filter((c) => c.complexity === "simple");
    remember("cost||divorce|CA|complexity", "simple");
    remember("cost||divorce|CA|answer", { rows: [simple], category: "divorce", state: "CA" });
    expect(page()).toContain("Your choice: ");
    expect(page()).not.toContain("Example");
    expect(page({ askPlace: true })).toContain("Example: ");
    expect(page({ initialState: "TX", example: await moderate("divorce", "TX") })).toContain("Example: ");
  });

  it("settlement estimator: the amounts and the answer", () => {
    keepSettlement();
    const html = renderToStaticMarkup(createElement(SettlementEstimatorForm));
    expect(text(html)).toContain("Your numbers: $250,000 settlement, 40% fee, $10,000 in case costs");
    expect(text(html)).toContain("$140,000");
    expect([...html.matchAll(/<input[^>]*type="text"[^>]*value="([^"]*)"/g)].map((m) => m[1])).toEqual(["250,000", "40", "10000", "0"]);
  });

  it("comparison: the lists and the two sides", async () => {
    const side = async (code: string, name: string) => ({ stateCode: code, stateName: name, costs: await getCostForPage("divorce", code) });
    remember("compare|state-1", "CA");
    remember("compare|state-2", "TX");
    remember("compare|matter-1", "divorce");
    remember("compare|states", { category: "divorce", states: [await side("CA", "California"), await side("TX", "Texas")] });
    expect(shown(createElement(CompareTool))).toContain("Your choice: divorce in California and Texas");
  });

  it("is forgotten with the saved data, and never leaves the page's memory", () => {
    keepSettlement();
    vi.stubGlobal("window", { localStorage: { length: 0, key: () => null, removeItem: () => {} }, dispatchEvent: () => true });
    clearAllCalculatorData();
    vi.unstubAllGlobals();
    expect(shown(createElement(SettlementEstimatorForm))).toContain("Example: ");
    const source = readFileSync(join(process.cwd(), "src/lib/hooks/use-kept.ts"), "utf8");
    expect(source).not.toMatch(/localStorage|sessionStorage|location|history|cookie/);
    expect(source.match(/remember\(/g)).toHaveLength(2);
    expect(source).toContain("useEffect(() => remember(key, value), [key, value]);");
  });
});

describe("the answer leads to the next question", () => {
  it("on a matter page, to the part of that page that answers it", async () => {
    for (const { slug } of CATEGORIES) {
      const html = await renderPage(MatterPage, { state: "california", slug: `${slug}-cost` });
      const link = html.match(new RegExp(`<a href="#([a-z-]+)"[^>]*>${ON_PAGE}</a>`));
      expect(link, slug).not.toBeNull();
      expect(html, slug).toContain(`id="${link![1]}"`);
    }
  });

  it("on the home page, to the guide, with no matter or state in the link", async () => {
    const html = await renderPage(HomePage as never);
    const link = html.match(new RegExp(`<a [^>]*href="([^"]+)"[^>]*>${IN_GUIDE}</a>`));
    expect(link?.[1]).toBe("/how-legal-fees-work");
    const guide = await renderPage(GuidePage as never);
    expect(guide).toMatch(new RegExp(`<a href="#why-costs-differ"[^>]*>${IN_GUIDE}</a>`));
  });

  it("not in the embedded calculator", async () => {
    const example = await moderate("divorce", "CA");
    const html = renderToStaticMarkup(
      createElement(CostCalculator, { initialCategory: "divorce", initialState: "CA", example, monetizationDisabled: true }),
    );
    expect(html).toContain("Example: ");
    expect(html).not.toContain(ON_PAGE);
    expect(html).not.toContain(IN_GUIDE);
  });
});

describe("every calculator is counted when a visitor uses it, and only then", () => {
  const source = readFileSync(join(process.cwd(), "src/components/calculator/cost-calculator.tsx"), "utf8");

  it("a press on the button is a use, although the example's choices were left as they are", () => {
    const press = source.slice(source.indexOf("const handleCalculate"), source.indexOf("const apply"));
    expect(press.indexOf("requireConsent()")).toBeGreaterThan(-1);
    expect(press.indexOf("markInteracted();")).toBeGreaterThan(press.indexOf("requireConsent()"));
    expect(press.indexOf("await runCalculate")).toBeGreaterThan(press.indexOf("markInteracted();"));
  });

  it("neither an effect nor values that come back count", () => {
    expect(source.match(/markInteracted\(\);/g)).toHaveLength(2);
    expect(source).not.toMatch(/useEffect/);
  });
});

describe("a link names the question, not the tool", () => {
  it("settlement tool", () => {
    const step = nextStepsFor("personal-injury", "Personal Injury").find((s) => s.id === "settlement_estimator");
    expect(step?.title).toBe("See how much of a settlement is left after fees and costs");
  });
});

describe("the fee guide opens with a short list of contents", () => {
  it("has at most seven entries, each leading to a section of the page", async () => {
    const entries = GUIDE_SECTIONS.filter((s) => s.contents);
    expect(entries.length).toBeGreaterThan(4);
    expect(entries.length).toBeLessThanOrEqual(7);
    expect(new Set(GUIDE_SECTIONS.map((s) => s.id)).size).toBe(GUIDE_SECTIONS.length);
    const html = await renderPage(GuidePage as never);
    const shown = text(html);
    for (const { id, contents, heading } of entries) {
      expect(html).toContain(`<a href="#${id}"`);
      expect(html).toContain(`<section id="${id}"`);
      expect(shown).toContain(contents!.replace("'", "&#x27;"));
      expect(shown).toContain(heading.replaceAll("'", "&#x27;").replaceAll('"', "&quot;"));
    }
  });
});
