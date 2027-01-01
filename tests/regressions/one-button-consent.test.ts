import { readFileSync } from "node:fs";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import SettlementPage from "@/app/settlement-estimator/page";
import { CompareTool } from "@/components/compare/compare-tool";
import { ComparisonForm } from "@/components/compare/comparison-form";
import { CostCalculator } from "@/components/calculator/cost-calculator";
import { SettlementEstimatorForm } from "@/components/calculator/settlement-estimator-form";
import { TermsGateRow } from "@/components/compliance/TermsGate";

const src = (file: string) => readFileSync(`src/components/${file}.tsx`, "utf8");
const TOOLS: [string, () => string, string, string][] = [
  ["cost calculator", () => renderToStaticMarkup(createElement(CostCalculator, {})), "Show the cost", "calculator/cost-calculator"],
  ["compare tool", () => renderToStaticMarkup(createElement(CompareTool, {})), "Compare", "compare/compare-tool"],
  ["settlement estimator", () => renderToStaticMarkup(createElement(SettlementEstimatorForm, {})), "Show what is left", "calculator/settlement-estimator-form"],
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

  it("the row's next neighbour is that button, so the tick asked for by a refused press can let the press through", () => {
    const row = html.slice(html.indexOf('data-compliance="terms-gate"'));
    let depth = 1;
    let end = 0;
    for (const tag of row.matchAll(/<(\/?)div\b[^>]*>/g)) {
      depth += tag[1] ? -1 : 1;
      if (depth === 0) {
        end = tag.index + tag[0].length;
        break;
      }
    }
    expect(row.slice(end, end + 8)).toBe("<button ");
    expect(row.slice(end).replace(/^<button\b[^>]*>/, "").startsWith(label)).toBe(true);
  });

  it("a result the visitor asked for is brought into view, clear of the sticky header", () => {
    const code = src(file);
    expect(code).toContain("revealAnswer(resultRef);");
    expect(code).not.toContain("scrollIntoView");
    // A line above the answer may fold away with the press, so nothing is measured before the next render.
    const reveal = readFileSync("src/lib/utils/reveal-answer.ts", "utf8");
    expect(reveal.indexOf("setTimeout(")).toBeLessThan(reveal.indexOf("getBoundingClientRect()"));
    expect(reveal).toContain('scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" })');
    if (file === "calculator/cost-calculator") {
      expect(code).toMatch(/<div ref=\{resultRef\} data-visit-section="answer" className="[^"]*scroll-mt-20/);
      return;
    }
    expect(code).toMatch(/<div ref=\{resultRef\} className="scroll-mt-20"/);
  });

  it("nothing is worked out without the visitor's own tick", () => {
    const code = src(file);
    expect(code.match(/termsGate\.requireConsent\(\)/g)!.length).toBeGreaterThanOrEqual(1);
    expect(code).not.toMatch(/setTicked|hasConsented/);
  });
});

describe("a list without a choice", () => {
  const LISTS = ["compare-state-1", "compare-state-2", "compare-category"];
  const form = (missing: string | null) =>
    renderToStaticMarkup(
      createElement(ComparisonForm, {
        missing, loading: false, consent: null, state1: "", state2: "", category: "", hours: "", problem: null, fees: [], filing: "",
        onState1Change() {}, onState2Change() {}, onCategoryChange() {}, onHoursChange() {}, onFiling() {}, onCompare() {},
      }),
    );

  it.each(LISTS)("compare: %s is named right under the list itself", (id) => {
    const html = form(id);
    expect(html.match(/role="alert"/g)).toHaveLength(1);
    const list = html.match(new RegExp(`<button(?=[^>]* id="${id}")[^>]*>`))!;
    expect(list[0]).toContain('aria-invalid="true"');
    expect(list[0]).toContain(`aria-describedby="${id}-missing"`);
    const rest = html.slice(list.index! + list[0].length);
    expect(rest.indexOf(`id="${id}-missing"`)).toBeLessThan(rest.search(/<label\b|role="combobox"|Compare<\/button>/));
    expect(form(null)).not.toMatch(/role="alert"|aria-invalid="true"/);
  });

  it.each(["calculator/cost-calculator", "compare/compare-tool"])("%s puts the cursor on it", (file) => {
    expect(src(file)).toMatch(/if \(missing\) \{\s*calcBlocked\("missing", [^;]+;\s*document\.getElementById\(missing\)\?\.focus\(\);\s*return;/);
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

  it("the tick asked for by a refused press brings up the numbers; a tick nobody asked for starts nothing", () => {
    const code = src("compliance/TermsGate");
    expect(code).toContain("pressWaits.current = blocked && e.target.checked;");
    expect(code).toMatch(/if \(!hasConsented \|\| !pressWaits\.current\) return;\s*pressWaits\.current = false;/);
    expect(code.match(/\.click\(\)/g)).toHaveLength(1);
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
    expect(gross).toBeLessThan(at("How it is worked out"));
    expect(gross).toBeLessThan(at("The signed agreement states the percentage"));
  });

  it("a number that is already in a field is selected, not typed after", () => {
    const code = src("calculator/settlement-estimator-form");
    expect(code.match(/<input\b/g)).toHaveLength(1);
    expect(code).toContain("onFocus={(e) => e.currentTarget.select()}");
  });
});
