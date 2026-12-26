import { describe, expect, it } from "vitest";
import { buildPairFaq } from "@/lib/seo/state-faq";
import { bankruptcyCourtFees } from "@/lib/seo/pair-text";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import { CATEGORIES, CATEGORY_MAP } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";

const main = (html: string) => {
  const start = html.indexOf("<main");
  return (start < 0 ? html : html.slice(start, html.indexOf("</main>")))
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ");
};

describe("an FAQ question is answered by the text under it", () => {
  const templates = CATEGORIES.flatMap((c) => (c.faqTemplates ?? []).map((t) => ({ slug: c.slug, q: t.questionTemplate, a: t.answerTemplate })));

  it("a question that asks how much, or what the total or the difference in costs is, gets amounts", () => {
    const v = templates.flatMap(({ slug, q, a }) => {
      const wanted = /^How much|^What does .+ cost\b|\btotal costs\b/.test(q) ? 1 : /difference between .+ costs\b/.test(q) ? 2 : 0;
      return (a.match(/\$[\d,]+/g) ?? []).length < wanted ? [`${slug}: ${q}`] : [];
    });
    expect(v).toEqual([]);
  });

  it("a question that asks what a deadline is gets one, and a yes-or-no question starts with yes or no", () => {
    const v = templates.flatMap(({ slug, q, a }) => {
      const asksTerm = /^What is the (?:statute of limitations|deadline)/.test(q);
      const yesNo = /^(?:Is|Are|Do|Does|Can) /.test(q) && !/ or /.test(q);
      return (asksTerm && !/\d+ years?/.test(a)) || (yesNo && !/^(?:Yes|No)\b/.test(a)) ? [`${slug}: ${q}`] : [];
    });
    expect(v).toEqual([]);
  });

  it("the two bankruptcy filing fees in the answer are the ones of the court's schedule", () => {
    for (const state of STATES) {
      const { chapter7, chapter13 } = bankruptcyCourtFees(state.code);
      const answer = buildPairFaq(CATEGORY_MAP.get("bankruptcy")!, state).find((e) => /file for bankruptcy/.test(e.question))!.answer;
      expect(answer, state.code).toContain(chapter7);
      expect(answer, state.code).toContain(chapter13);
    }
  });
});

describe("the list that ends with a note about fee lines holds fees and the two pricing inputs only", () => {
  it.each(CATEGORIES.map((c) => [c.slug] as const))("%s", async (slug) => {
    const html = await renderPage(StateCategoryPage as never, { state: "ohio", slug: `${slug}-cost` } as never);
    expect(main(html)).not.toMatch(/Fee arrangement \(hourly/);
  });
});
