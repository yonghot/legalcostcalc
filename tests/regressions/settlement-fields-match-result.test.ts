import { readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { SettlementEstimatorForm } from "@/components/calculator/settlement-estimator-form";
import { getFacts } from "@/lib/services/official-facts-service";
import SettlementPage from "@/app/settlement-estimator/page";
import { estimateSettlementNet, readTypedNumber } from "@/lib/utils/settlement-estimator";
import { renderPage } from "./helpers/render";

const FORM = readFileSync(join(process.cwd(), "src/components/calculator/settlement-estimator-form.tsx"), "utf8");

describe("settlement estimator: a result only ever comes from the amounts in the fields", () => {
  it.each([
    ["90000", 90000],
    ["90,000", 90000],
    ["1,250,000", 1250000],
    ["$90,000.50", 90000.5],
    [" 90 000 ", 90000],
    ["33.33%", 33.33],
    [".5", 0.5],
    ["5.", 5],
    ["0", 0],
  ])("reads %j as %d", (text, value) => {
    expect(readTypedNumber(text)).toBe(value);
  });

  it.each(["5e", "1e5", "-", "-500", ".", "abc", "90k", "1.2.3", "33,33", "10,00", "1,0000", ",000"])("does not read %j as a number, or as 0", (text) => {
    expect(readTypedNumber(text)).toBeNaN();
    expect(readTypedNumber(text, 0)).toBeNaN();
    expect(estimateSettlementNet({ grossSettlement: 90000, contingencyPct: 33.33, caseCosts: readTypedNumber(text, 0) })).toMatchObject({
      ok: false,
      error: "INVALID_CASE_COSTS",
    });
  });

  it("counts case costs as $0 only when the field is blank", () => {
    expect(readTypedNumber("", 0)).toBe(0);
    expect(readTypedNumber("  ", 0)).toBe(0);
    expect(readTypedNumber("")).toBeNaN();
  });

  it("drops the result on every edit and shows only amounts read the same way", () => {
    expect(FORM).toMatch(/function edit\([\s\S]{0,160}setOutput\(null\);[\s\S]{0,40}set\(v\);/);
    const handlers = [...FORM.matchAll(/<NumberField\b[\s\S]*?onChange=\{([^}]*)\}/g)].map((m) => m[1]);
    expect(handlers).toEqual(["edit(setGross)", "edit(setPct)", "edit(setCosts)", "edit(setBills)"]);
    expect(FORM).not.toMatch(/parseFloat|\bNumber\(|type="number"/);
    expect(FORM).not.toMatch(/Attorney Fee \(\$\{pct\}/);
  });

  it("every hint a field points to is on the page", async () => {
    const html = await renderPage(SettlementPage);
    const targets = [...html.matchAll(/<input[^>]*aria-describedby="([^"]+)"/g)].map((m) => m[1]);
    expect(targets).toHaveLength(4);
    for (const id of targets) expect(html, id).toContain(`id="${id}"`);
  });

  it("starts with no share of its own, and a state page's limit stands beside the empty box", async () => {
    const html = await renderPage(SettlementPage);
    expect(html).toContain("The percentage is in the fee agreement.");
    expect(html).not.toMatch(/33\.33|33.40%|alllaw/i);
    const limits = getFacts("MI", "fees/contingency-limit");
    const embedded = renderToStaticMarkup(createElement(SettlementEstimatorForm, { limits }));
    expect(embedded).toContain(limits[0]!.sources[0]!.url.replace(/&/g, "&amp;"));
  });
});
