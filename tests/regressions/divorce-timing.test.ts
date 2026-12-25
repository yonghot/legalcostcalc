import { describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import EmbedPage from "@/app/embed/[state]/[slug]/page";
import { CostResult } from "@/components/calculator/cost-result";
import { CATEGORIES } from "@/lib/constants/categories";
import { divorceTiming, durationCaveat, durationNote, legalMinimumDuration } from "@/lib/constants/divorce-timing";
import { STATES } from "@/lib/constants/states";
import { getCostForPage } from "@/lib/services/cost-service";

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;|&rsquo;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
const page = (state: string, slug = "divorce-cost") => renderPage(StateCategoryPage, { state, slug } as never);
const MONTH_RANGE = /\b\d+\s*[-–]\s*\d+ months?\b/;
const LEFT_OUT = "leave out any waiting period or time living apart that state law requires before a divorce is final";

describe("California divorce: the legal minimum replaces the national month ranges", () => {
  it("the page shows the minimum, the 2027 change and the official forms, and no month range or per-month figure", async () => {
    const html = await page("california");
    const body = text(html);
    expect(body).not.toMatch(MONTH_RANGE);
    expect(body).not.toMatch(/a month of elapsed time|a month at the/);
    // Three case rows, the answer panel and the duration block further down.
    expect(body.split("At least 6 months and 1 day").length - 1).toBeGreaterThanOrEqual(5);
    expect(body).toContain("California sets a minimum wait of six months and one day; from January 1, 2027, a judge may shorten it for good cause.");
    expect(body).toContain("From January 1, 2027, a judge may shorten or waive that wait, but only after finding good cause and only when the spouses have resolved all material issues.");
    for (const s of divorceTiming("CA", "divorce")!.sources) expect(html).toContain(`href="${s.url}"`);
  });

  it("so do the embed and the calculator result, at every complexity", async () => {
    const embed = text(await renderPage(EmbedPage, { state: "california", slug: "divorce-cost" } as never));
    expect(embed).not.toMatch(MONTH_RANGE);
    expect(embed).toContain("At least 6 months and 1 day");
    const costs = await getCostForPage("divorce", "CA");
    expect(costs).toHaveLength(3);
    for (const cost of costs) {
      const result = text(renderToStaticMarkup(createElement(CostResult, { results: [cost], stateName: "California", categoryName: "Divorce", categorySlug: "divorce", stateCode: "CA", stateSlug: "california", monetizationDisabled: true })));
      expect(result, cost.complexity).toContain("At least 6 months and 1 day");
      expect(result, cost.complexity).toContain("Set by California law at every complexity level.");
      expect(result, cost.complexity).not.toMatch(MONTH_RANGE);
    }
  });

  it("other California matters keep the national ranges", async () => {
    expect(legalMinimumDuration("CA", "dui")).toBeNull();
    expect(text(await page("california", "dui-cost"))).toMatch(MONTH_RANGE);
  });
});

describe("South Carolina divorce: the year apart is stated wherever the ranges are", () => {
  it("under the tier cards, in the duration card, in the first answer and in the FAQ", async () => {
    const html = await page("south-carolina");
    const body = text(html);
    expect(body).toMatch(MONTH_RANGE);
    expect(body).toContain("(a national assumption that leaves out the year apart a no-fault divorce requires)");
    expect(body).toContain("It does not include the year of living apart that a no-fault divorce requires in South Carolina.");
    expect(body.split("requires the spouses to have lived separate and apart for one year").length - 1).toBe(2);
    expect(body).toContain("The month ranges and the monthly figures above do not include that year.");
    expect(body).toContain("On fault grounds other than desertion, no divorce is granted until three months after filing.");
    expect(html).toContain('href="https://www.scstatehouse.gov/code/t20c003.php"');
  });
});

describe("every other divorce page says the ranges leave out what state law adds", () => {
  it("the note and the caveat cover all 51 jurisdictions and no other matter type", () => {
    for (const s of STATES) {
      const note = durationNote(s.code, "divorce");
      if (s.code === "CA") expect(note).not.toContain("national assumption");
      else expect(note, s.code).toMatch(s.code === "SC" ? /do not include that year/ : new RegExp(LEFT_OUT));
      expect(durationCaveat(s.code, "divorce"), s.code).toBeTruthy();
      for (const c of CATEGORIES) {
        if (c.slug === "divorce") continue;
        expect(durationNote(s.code, c.slug)).toBe("Durations are a national assumption, the same in every state.");
        expect(durationCaveat(s.code, c.slug)).toBeNull();
      }
    }
  });

  it.each(["north-carolina", "georgia", "new-york"])("%s prints it by the tier cards and in the FAQ", async (slug) => {
    const body = text(await page(slug));
    expect(body).toMatch(MONTH_RANGE);
    expect(body.split(LEFT_OUT).length - 1).toBe(2);
    expect(body).toContain("(a national assumption that leaves out state waiting periods)");
    expect(body).toContain("It leaves out any waiting period or time living apart that state law requires.");
  });
});
