import "./helpers/render";
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import DivorceCostByStatePage from "@/app/divorce-cost-by-state/page";
import IncomeLimitsPage from "@/app/chapter-7-income-limits/page";
import { CATEGORIES } from "@/lib/constants/categories";

/*
 * Convergence order 2026-10-11 02:40: static category templates and the divorce hub state what they define or what the
 * data shows. A comparative, superlative, causal, frequency or quantity claim that no row can decide does not appear.
 */

const UNDECIDABLE =
  /\b(?:typically|generally|usually|often|most (?:personal|cases|complex)|significantly|substantially|largest|biggest|least expensive|primarily|mainly|almost entirely|which is why|well above|worth it|more availability|smaller caseloads|a few thousand|vary so much)\b|\b2-5%|33-40%/i;

const templateText = (c: (typeof CATEGORIES)[number]) =>
  [...(c.faqTemplates ?? []).map((t) => t.answerTemplate), ...(c.costFormationNotes ?? [])].join(" ");

describe("convergence: category templates define things and make no claim the rows cannot decide", () => {
  it("no FAQ answer or cost-formation note carries a comparative, frequency or quantity verdict", () => {
    const bad = CATEGORIES.flatMap((c) => {
      const hit = templateText(c).match(UNDECIDABLE);
      return hit ? [`${c.slug}: ${hit[0]}`] : [];
    });
    expect(CATEGORIES.length).toBe(8);
    expect(bad).toEqual([]);
  });

  it("positive control: the checker flags the earlier wording of each removed claim", () => {
    const earlier = [
      "is significantly cheaper",
      "substantially increasing legal costs",
      "Most personal injury lawyers in Texas work on contingency",
      "The attorney receives a percentage (typically 33-40%)",
      "generally range from 2-5% of the purchase price",
      "which is why complex-case costs run well above the simple-case median",
      "can be worth it for serious charges",
      "The biggest cost driver in probate",
      "often exceed the attorney fee alone",
      "Simple estates may cost a few thousand dollars",
    ];
    for (const sentence of earlier) expect(sentence, sentence).toMatch(UNDECIDABLE);
  });
});

describe("convergence: the divorce hub draws no conclusion from its figures", () => {
  const full = renderToStaticMarkup(createElement(DivorceCostByStatePage))
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");

  it("shows no modeled column and no typical, substantial or causal wording", () => {
    // A court's own words, quoted, are not our claim.
    const text = full.replace(/“[^”]*”/g, " ");
    expect(text).not.toMatch(/\(median\)|median estimated|\(typical\)|typical (?:total cost|attorney fee)|typically resolved|often expert witnesses|requiring discovery/i);
    expect(text).toContain("filing fee");
  });
});

describe("the income line page states no usual case or likely result", () => {
  it("has no typical, usual or likely wording", () => {
    const text = renderToStaticMarkup(createElement(IncomeLimitsPage)).replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ");
    expect(text).not.toMatch(/\btypical|\btypically|usually qualif|most (?:people|filers)|likely/i);
    expect(text).toContain("income line");
  });
});
