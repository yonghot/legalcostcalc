import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import SettlementPage from "@/app/settlement-estimator/page";
import { CompareTool } from "@/components/compare/compare-tool";
import { CostCalculator } from "@/components/calculator/cost-calculator";
import { SettlementEstimatorForm } from "@/components/calculator/settlement-estimator-form";
import { TermsGateRow } from "@/components/compliance/TermsGate";

const src = (file: string) => readFileSync(`src/components/${file}.tsx`, "utf8");
const TOOLS: [string, () => string, string, string][] = [
  ["cost calculator", () => renderToStaticMarkup(createElement(CostCalculator, {})), "Calculate Cost", "calculator/cost-calculator"],
  ["compare tool", () => renderToStaticMarkup(createElement(CompareTool, {})), "Compare", "compare/compare-tool"],
  ["settlement estimator", () => renderToStaticMarkup(createElement(SettlementEstimatorForm, {})), "Estimate My Net", "calculator/settlement-estimator-form"],
];
const buttonOf = (html: string, label: string) =>
  [...html.matchAll(/<button\b[^>]*>(?:(?!<\/button>)[\s\S])*<\/button>/g)].map((m) => m[0]).filter((b) => b.replace(/<[^>]*>/g, "").trim() === label);

describe.each(TOOLS)("%s: one button, and it always answers", (_name, render, label, file) => {
  const html = render();

  it("the button is live from the first paint, and there is no second one to find", () => {
    const main = buttonOf(html, label);
    expect(main).toHaveLength(1);
    expect(main[0]).not.toMatch(/ disabled=""|aria-disabled="true"/);
    expect(main[0]).toContain("h-11");
    expect(buttonOf(html, "Continue")).toEqual([]);
  });

  it("the consent box is unticked, in the served page, and directly before the button", () => {
    const boxes = [...html.matchAll(/<input[^>]*id="terms-gate-checkbox"[^>]*>/g)];
    expect(boxes).toHaveLength(1);
    expect(boxes[0]![0]).not.toMatch(/\schecked/);
    const between = html.slice(boxes[0]!.index, html.indexOf(buttonOf(html, label)[0]!));
    expect(between.length).toBeGreaterThan(0);
    expect(between).not.toMatch(/<(?:button|select|h2|h3)\b/);
  });

  it("nothing is worked out without the visitor's own tick", () => {
    const code = src(file);
    expect(code.match(/termsGate\.requireConsent\(\)/g)!.length).toBeGreaterThanOrEqual(1);
    expect(code).not.toMatch(/setTicked|hasConsented/);
  });
});

describe("the consent row", () => {
  const row = (hasConsented: boolean | null, attempts: number) =>
    renderToStaticMarkup(createElement(TermsGateRow, { gate: { hasConsented, attempts, setTicked: () => {} } }));

  it("says what is missing after a press without the tick, and stops as soon as the box is ticked", () => {
    expect(row(false, 0)).not.toContain('role="alert"');
    expect(row(false, 1)).toContain("Tick the box above to see the estimate.");
    expect(row(true, 1)).not.toContain('role="alert"');
  });

  it("is ticked only by the visitor: asking for consent does not give it", () => {
    const code = src("compliance/TermsGate");
    const ask = code.slice(code.indexOf("const requireConsent"), code.indexOf("return { hasConsented"));
    expect(ask).not.toMatch(/setTicked|writeStoredConsent|setHasConsented/);
    expect(code).toContain("useState<boolean | null>(null)");
  });
});

describe("settlement estimator on a phone", () => {
  it("the fields come before the explanation of the formula and before the source note", async () => {
    const html = await renderPage(SettlementPage);
    const at = (text: string) => {
      expect(html.split(text), text).toHaveLength(2);
      return html.indexOf(text);
    };
    const gross = at("Gross Settlement Amount");
    expect(gross).toBeLessThan(at("How the estimate works"));
    expect(gross).toBeLessThan(at("The signed agreement states the percentage that applies"));
  });

  it("a number that is already in a field is selected, not typed after", () => {
    const code = src("calculator/settlement-estimator-form");
    expect(code.match(/<input\b/g)).toHaveLength(1);
    expect(code).toContain("onFocus={(e) => e.currentTarget.select()}");
  });
});
