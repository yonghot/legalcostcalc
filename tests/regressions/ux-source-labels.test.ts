import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "./helpers/render";
import { AnswerDetails, AnswerPanel } from "@/components/calculator/answer-panel";
import { exampleAnswer } from "@/lib/calculator-answer";
import { RATE_CREDIT } from "@/lib/constants/costs";
import { costPair } from "@/lib/services/cost-pair-service";

describe("UX P1-3: result sources are named, not numbered", () => {
  it("the calculator's links carry the source's name", () => {
    const answer = exampleAnswer(costPair("immigration", "AL"))!;
    const html =
      renderToStaticMarkup(createElement(AnswerPanel, { answer, kind: "example" })) +
      renderToStaticMarkup(createElement(AnswerDetails, { answer }));
    const chips = [...html.matchAll(/<a\b[^>]*href="(https:\/\/[^"]+)"[^>]*>([^<]*)</g)].map((m) => m[2]);
    expect(chips).toEqual([RATE_CREDIT.label, answer.fee!.source.label.replace(/'/g, "&#x27;")]);
    expect(html).not.toMatch(/Source \d/);
  });
});
