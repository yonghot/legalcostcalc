import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { AnswerPanel } from "@/components/calculator/answer-panel";
import { buildAnswer } from "@/lib/calculator-answer";
import { costPair } from "@/lib/services/cost-pair-service";

const PX: Record<string, number> = { "text-sm": 14, "text-base": 17, "text-lg": 17, "text-xl": 20.5, "text-2xl": 25, "text-3xl": 30, "text-4xl": 36, "text-5xl": 44 };

describe("the answer number of the calculator fits a 320px phone", () => {
  // Page padding 16px and panel padding 12px on each side.
  const ROOM = 320 - 2 * 16 - 2 * 12;

  it.each([
    ["10", null],
    ["100", "498"],
    ["2000", "430"],
  ])("on one line, for %s hours", (hours, rate) => {
    const answer = buildAnswer(costPair("bankruptcy", "DC"), { mode: "hours", hours, rate, quote: "", filing: "" })!;
    const html = renderToStaticMarkup(createElement(AnswerPanel, { answer, kind: "yours" }));
    expect(html).toContain('class="rounded-md bg-teal-50 p-3 sm:p-6"');
    const [, className, amount] = html.match(/<p\b[^>]* class="([^"]*text-teal-700[^"]*)"[^>]*>([^<]+)<\/p>/)!;
    expect(amount!.length * 0.6 * PX[className!.split(" ").find((c) => c in PX)!]!).toBeLessThanOrEqual(ROOM);
  });
});
