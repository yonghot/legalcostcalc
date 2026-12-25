import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import costs from "@/data/seed/costs.json";
import { AnswerPanel } from "@/components/calculator/answer-panel";
import { CostDisplay } from "@/components/shared/cost-display";

const PX: Record<string, number> = { "text-sm": 14, "text-base": 17, "text-lg": 17, "text-xl": 20.5, "text-2xl": 25, "text-3xl": 30, "text-4xl": 36, "text-5xl": 44 };
// Measured on a phone: the card leaves the screen less 34px, its padding is 24px a side, and the two dashes with their gaps take 34px.
const CARD_MARGINS = 34;
const CARD_PADDING = 24;
const SEPARATORS = 34;

interface Row {
  category: string;
  state_code: string;
  complexity: string;
  cost_low: number;
  cost_median: number;
  cost_high: number;
}

function line(row: Row) {
  const html = renderToStaticMarkup(createElement(CostDisplay, { costRange: { low: row.cost_low, median: row.cost_median, high: row.cost_high } }));
  const box = html.match(/<div class="([^"]*items-baseline[^"]*)">/)![1];
  const amounts = [...html.matchAll(/<span class="(tabular-nums[^"]*)">([^<]+)<\/span>/g)].map(([, className, text]) => ({ className, text }));
  expect(amounts).toHaveLength(3);
  const size = (className: string, screen: number): number => {
    const wide = className.match(/min-\[(\d+)px\]:(text-(?:\w+))/);
    const name = wide && screen >= Number(wide[1]) ? wide[2] : className.split(" ").find((c) => c in PX)!;
    return PX[name];
  };
  return {
    box,
    need: (screen: number) => SEPARATORS + amounts.reduce((sum, a) => sum + a.text.length * 0.6 * size(a.className, screen), 0),
    room: (screen: number) => screen - CARD_MARGINS - 2 * CARD_PADDING + 2 * 4 * Number(box.match(/-mx-(\d+)/)?.[1] ?? 0),
  };
}

// On a 320px screen "$16,450 – $24,150 – $38,400" was cut by the card to "16,450 – $24,150 – $38,40".
describe("the three amounts of a result fit a phone", () => {
  it.each([320, 360, 375])("on one line inside the card at %ipx, for every row of the seed data", (screen) => {
    const over = (costs as Row[]).flatMap((row) => {
      const l = line(row);
      return l.need(screen) > l.room(screen) + 2 ? [`${row.state_code} ${row.category} ${row.complexity}: ${l.need(screen).toFixed(0)} > ${l.room(screen)}`] : [];
    });
    expect(over).toEqual([]);
  });

  it("each amount has its own name under it, not the name of a neighbour", () => {
    const html = renderToStaticMarkup(createElement(CostDisplay, { costRange: { low: 5900, median: 10600, high: 17700 } }));
    const pairs = [...html.matchAll(/<span class="inline-flex flex-col items-center"><span class="tabular-nums[^"]*">([^<]+)<\/span> <span[^>]*>(\w+)<\/span><\/span>/g)].map((m) => [m[1], m[2]]);
    expect(pairs).toEqual([["$5,900", "Low"], ["$10,600", "Median"], ["$17,700", "High"]]);
  });

  it("wraps instead of being cut when the reader's text is larger", () => {
    expect(line((costs as Row[])[0]).box).toMatch(/\bflex-wrap\b/);
  });
});

describe("the answer number of the calculator fits a 320px phone", () => {
  // Page padding 16px and panel padding 12px on each side.
  const ROOM = 320 - 2 * 16 - 2 * 12;

  it("on one line, for every median of the seed data and for $1,234,567", () => {
    const over = [...new Set((costs as Row[]).map((r) => r.cost_median)), 1234567].filter((median) => {
      const html = renderToStaticMarkup(
        createElement(AnswerPanel, {
          categoryName: "Divorce",
          stateName: "California",
          cost: {
            category: "divorce", stateCode: "CA", complexity: "moderate", commonFees: [], typicalDuration: "6 months", sources: [], lastUpdated: "2026-01-01",
            costRange: { low: median, median, high: median },
            hourlyRate: { low: 1, median: 2, high: 3 },
          },
        }),
      );
      expect(html).toContain('class="rounded-md bg-teal-50 p-3 sm:p-6"');
      const [, className, amount] = html.match(/<p class="([^"]*text-teal-700[^"]*)">([^<]+)<\/p>/)!;
      return amount!.length * 0.6 * PX[className!.split(" ").find((c) => c in PX)!]! > ROOM;
    });
    expect(over).toEqual([]);
  });
});
