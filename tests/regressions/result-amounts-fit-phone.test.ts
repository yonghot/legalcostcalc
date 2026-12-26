import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import costs from "@/data/seed/costs.json";
import { AnswerPanel } from "@/components/calculator/answer-panel";

const PX: Record<string, number> = { "text-sm": 14, "text-base": 17, "text-lg": 17, "text-xl": 20.5, "text-2xl": 25, "text-3xl": 30, "text-4xl": 36, "text-5xl": 44 };
interface Row {
  category: string;
  state_code: string;
  complexity: string;
  cost_low: number;
  cost_median: number;
  cost_high: number;
}

function panel(low: number, median: number, high: number) {
  return renderToStaticMarkup(
    createElement(AnswerPanel, {
      categoryName: "Divorce",
      stateName: "California",
      cost: {
        category: "divorce", stateCode: "CA", complexity: "moderate", commonFees: [], typicalDuration: "6 months", sources: [], id: "example", contingencyFee: null, lastVerifiedAt: "2026-01-01",
        costRange: { low, median, high },
        hourlyRate: { low: 1, median: 2, high: 3 },
      },
    }),
  );
}

// On a 320px screen "$16,450 – $24,150 – $38,400" was once cut by its card.
describe("the range of a result is never cut on a phone", () => {
  it("is one sentence that may wrap, with both ends, for every row of the seed data", () => {
    const usd = (n: number) => `$${n.toLocaleString("en-US")}`;
    for (const row of costs as Row[]) {
      const [, className, words] = panel(row.cost_low, row.cost_median, row.cost_high)
        .replace(/<!-- -->/g, "")
        .match(/<p class="([^"]*)">(Range [^<]+)<\/p>/)!;
      expect(words).toBe(`Range ${usd(row.cost_low)} to ${usd(row.cost_high)}`);
      expect(className).not.toMatch(/nowrap|truncate|overflow-hidden/);
    }
  });
});

describe("the answer number of the calculator fits a 320px phone", () => {
  // Page padding 16px and panel padding 12px on each side.
  const ROOM = 320 - 2 * 16 - 2 * 12;

  it("on one line, for every median of the seed data and for $1,234,567", () => {
    const over = [...new Set((costs as Row[]).map((r) => r.cost_median)), 1234567].filter((median) => {
      const html = panel(median, median, median);
      expect(html).toContain('class="rounded-md bg-teal-50 p-3 sm:p-6"');
      const [, className, amount] = html.match(/<p\b[^>]* class="([^"]*text-teal-700[^"]*)"[^>]*>([^<]+)<\/p>/)!;
      return amount!.length * 0.6 * PX[className!.split(" ").find((c) => c in PX)!]! > ROOM;
    });
    expect(over).toEqual([]);
  });
});
