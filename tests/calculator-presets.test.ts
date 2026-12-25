/**
 * tests/calculator-presets.test.ts — U-01 preset one-click scenarios
 * (부속U §4/§5).
 *
 * Covers:
 *   1. Dataset/engine equality — every preset in
 *      src/lib/constants/presets.ts resolves to a REAL row in
 *      src/data/seed/costs.json (never a fabricated/rounded value).
 *   2. Copy hygiene — neutral "Example: ..." framing, no advice verbs
 *      (YMYL rule, design/tone.md "Words" section).
 *   3. Render — the calculator's example is a row of the data, with no ad
 *      marker near the choices.
 *   4. TermsGate non-bypass — source-level audit that the calculator never
 *      writes consent.
 */
import { describe, it, expect, vi } from "vitest";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import rawCosts from "../src/data/seed/costs.json";
import { CALCULATOR_PRESETS } from "@/lib/constants/presets";

vi.mock("next/navigation", () => ({
  usePathname: () => "/",
  notFound: () => {
    throw new Error("notFound() must not be reached in this test");
  },
}));

vi.mock("next/link", async () => {
  const { createElement: h } = await import("react");
  return {
    default: ({
      href,
      children,
      className,
    }: {
      href: string;
      children?: ReactNode;
      className?: string;
    }) => h("a", { href, className }, children),
  };
});

import { CostCalculator } from "@/components/calculator/cost-calculator";

interface CostCell {
  category: string;
  state_code: string;
  complexity: string;
}

const costs = rawCosts as CostCell[];

function readSource(relPath: string): string {
  return readFileSync(path.resolve(__dirname, "..", relPath), "utf8");
}

describe("U-01 — CALCULATOR_PRESETS dataset/engine equality", () => {
  it("has 2-3 presets (부속U §4 acceptance: '2~3개')", () => {
    expect(CALCULATOR_PRESETS.length).toBeGreaterThanOrEqual(2);
    expect(CALCULATOR_PRESETS.length).toBeLessThanOrEqual(3);
  });

  it("every preset {category, stateCode, complexity} resolves to a real costs.json row", () => {
    for (const preset of CALCULATOR_PRESETS) {
      const match = costs.find(
        (c) =>
          c.category === preset.category &&
          c.state_code === preset.stateCode &&
          c.complexity === preset.complexity,
      );
      expect(
        match,
        `preset "${preset.id}" (${preset.category}/${preset.stateCode}/${preset.complexity}) must exist in costs.json`,
      ).toBeDefined();
    }
  });

  it("includes the three 부속U §5 scenarios for legalcostcalc: CA divorce simple, NY estate-planning simple, TX dui moderate", () => {
    const has = (category: string, stateCode: string, complexity: string) =>
      CALCULATOR_PRESETS.some(
        (p) => p.category === category && p.stateCode === stateCode && p.complexity === complexity,
      );
    expect(has("divorce", "CA", "simple")).toBe(true);
    expect(has("estate-planning", "NY", "simple")).toBe(true);
    expect(has("dui", "TX", "moderate")).toBe(true);
  });

  it("preset ids are unique", () => {
    const ids = CALCULATOR_PRESETS.map((p) => p.id);
    expect(new Set(ids).size).toBe(ids.length);
  });
});

describe("U-01 — preset label copy hygiene (YMYL: neutral, non-advisory)", () => {
  const ADVICE_VERB_PATTERN = /\b(should|must|need to|recommend|guarantee(?:d)?|best|cheapest)\b/i;

  it("every label starts with the neutral 'Example:' framing", () => {
    for (const preset of CALCULATOR_PRESETS) {
      expect(preset.label.startsWith("Example:")).toBe(true);
    }
  });

  it("no label contains an advice verb or superlative", () => {
    for (const preset of CALCULATOR_PRESETS) {
      expect(preset.label).not.toMatch(ADVICE_VERB_PATTERN);
    }
  });
});

describe("U-01 — the example the calculator shows is a row of the data, with no ad near the choices", () => {
  const cell = (rawCosts as unknown as Array<Record<string, unknown> & CostCell>).find(
    (c) => c.category === "divorce" && c.state_code === "CA" && c.complexity === "moderate",
  )!;
  const example = {
    category: "divorce",
    stateCode: "CA",
    complexity: "moderate" as const,
    costRange: {
      low: cell.cost_low as number,
      median: cell.cost_median as number,
      high: cell.cost_high as number,
    },
    hourlyRate: {
      low: cell.hourly_rate_low as number,
      median: cell.hourly_rate_median as number,
      high: cell.hourly_rate_high as number,
    },
    commonFees: cell.common_fees as string[],
    typicalDuration: cell.typical_duration as string,
    sources: cell.sources as string[],
    lastUpdated: "2026-01-01",
  };
  const html = renderToStaticMarkup(
    createElement(CostCalculator, { initialCategory: "divorce", initialState: "CA", example }),
  );

  it("shows the row's median and range, framed as an example", () => {
    const money = (n: number) => `$${n.toLocaleString("en-US")}`;
    expect(html).toContain("Example: some terms to settle");
    expect(html).toContain(money(example.costRange.median));
    expect(html).toContain(money(example.costRange.low));
    expect(html).toContain(money(example.costRange.high));
  });

  it("has zero ad markers in the pre-calculation markup (extends tests/ad-proximity.test.ts K05 guarantee)", () => {
    for (const marker of ["adsbygoogle", "<ins"]) {
      expect(html).not.toContain(marker);
    }
  });

  it("keeps the case rows and the button inside the K05 ad-exclusion zone, and the answer outside it", () => {
    const at = (marker: string) => html.indexOf(marker);
    expect(at('data-ad-exclusion-zone="calculator-widget"')).toBeGreaterThan(-1);
    expect(at('data-ad-exclusion-zone="calculator-widget"')).toBeLessThan(at('type="radio"'));
    expect(at("Calculate Cost")).toBeLessThan(at("Example: "));
  });
});

describe("U-01 — the consent box is never ticked by the calculator (source audit)", () => {
  const src = readSource("src/components/calculator/cost-calculator.tsx");

  it("never writes consent: a result comes only after termsGate.requireConsent(), or a later change once agreed", () => {
    expect(src).not.toMatch(/setTicked|writeStoredConsent|localStorage/);
    expect(src).toMatch(/if \(!termsGate\.requireConsent\(\)\) return;\s+armedRef\.current = true;/);
    expect(src).toMatch(/if \(armedRef\.current && termsGate\.agreed && /);
    expect(src.match(/runCalculate\(/g)).toHaveLength(2);
  });

  it("calculator_complete's event params never include an input value — only calc_type", () => {
    const trackCallMatch = src.match(/trackEvent\("calculator_complete",\s*\{[^}]*\}\)/);
    expect(trackCallMatch).not.toBeNull();
    expect(trackCallMatch![0]).not.toMatch(/stateCode|complexity/);
    expect(trackCallMatch![0]).toContain("calc_type");
  });
});
