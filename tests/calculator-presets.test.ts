/**
 * The calculator's example is a row of the data (never an invented number), no ad sits near the
 * choices, and the calculator never writes consent.
 */
import { describe, it, expect, vi } from "vitest";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { readFileSync } from "node:fs";
import path from "node:path";
import rawCosts from "../src/data/seed/costs.json";
import { renderPage } from "./regressions/helpers/render";
import HomePage from "@/app/page";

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


function readSource(relPath: string): string {
  return readFileSync(path.resolve(__dirname, "..", relPath), "utf8");
}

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
    id: "example", contingencyFee: null, lastVerifiedAt: "2026-01-01",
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

  it("the home page opens with that row, named as an example", async () => {
    const home = await renderPage(HomePage);
    const money = (n: number) => `$${n.toLocaleString("en-US")}`;
    expect(home).toContain("Example: divorce in California, some terms to settle");
    expect(home).toContain(money(example.costRange.median));
    expect(home.replace(/<!-- -->/g, "")).toContain(`Range ${money(example.costRange.low)} to ${money(example.costRange.high)}`);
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
