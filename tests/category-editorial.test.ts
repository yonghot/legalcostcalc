/** The "what moves the hours" notes and the visible questions of a state x matter page. */
import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import "./regressions/helpers/render";
import { CostDrivers, PageFaq } from "@/components/seo/category-editorial";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { buildPairFaq } from "@/lib/seo/state-faq";

const ADVICE = [/you should/i, /we recommend/i, /you need to/i, /you must file/i, /best (attorney|lawyer|choice)/i, /guaranteed/i, /will win/i];

const HEADINGS: Record<string, string> = { "personal-injury": "What moves the cost", bankruptcy: "What raises the price", dui: "What raises the price" };

describe("cost formation notes", () => {
  it("every matter has its own, shared with no other", () => {
    const notes = CATEGORIES.map((c) => (c.costFormationNotes ?? []).join(" "));
    expect(notes.every((text) => text.length > 0)).toBe(true);
    expect(new Set(notes).size).toBe(CATEGORIES.length);
  });

  it("stand under one heading that says what they are about", () => {
    for (const categoryInfo of CATEGORIES) {
      const html = renderToStaticMarkup(createElement(CostDrivers, { categoryInfo }));
      expect(html).toContain(HEADINGS[categoryInfo.slug] ?? "What moves the hours");
    }
  });
});

describe("questions and answers", () => {
  it("are visible text with no advice, on every pair", () => {
    for (const state of STATES) {
      for (const category of CATEGORIES) {
        const questions = buildPairFaq(category, state);
        expect(questions.length, `${state.slug}/${category.slug}`).toBeGreaterThan(0);
        expect(new Set(questions.map((q) => q.question)).size).toBe(questions.length);
        const html = renderToStaticMarkup(createElement(PageFaq, { questions }));
        expect(html.match(/<dt/g)).toHaveLength(questions.length);
        expect(html).not.toContain("application/ld+json");
        for (const pattern of ADVICE) expect(html).not.toMatch(pattern);
      }
    }
  });

  it("renders nothing without a question", () => {
    expect(renderToStaticMarkup(createElement(PageFaq, { questions: [] }))).toBe("");
  });
});
