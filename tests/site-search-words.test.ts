import { describe, expect, it } from "vitest";
import { searchSite } from "@/lib/site-search";
import { INDEXED_PAGES } from "@/lib/index-policy";

const PAGES = INDEXED_PAGES.map((p) => [p.state.code, p.category.slug] as const);
const hrefs = (query: string) => searchSite(query, PAGES).map((r) => r.href);

describe("the words people type lead to the page that answers them", () => {
  it.each([
    ["hourly rate", "/how-legal-fees-work"],
    ["filing fee", "/divorce-cost-by-state"],
    ["means test", "/chapter-7-income-limits"],
    ["income limit", "/chapter-7-income-limits"],
    ["fee waiver", "/category/bankruptcy"],
    ["public defender", "/category/criminal-defense"],
    ["small claims limit", "/legal-cost-statistics#small-claims-limit"],
  ])("%s", (query, first) => {
    expect(hrefs(query)[0]).toBe(first);
  });

  it("with a state named, it goes to that state's pages", () => {
    expect(hrefs("small claims limit texas")[0]).toBe("/texas#going-to-court");
    expect(hrefs("public defender in ohio").every((href) => /^\/ohio\b/.test(href))).toBe(true);
    expect(hrefs("filing fee divorce california")[0]).toBe("/california/divorce-cost#court-fees");
  });

  it("never lists a page twice and never links a matter page outside the index", () => {
    const linkable = new Set(INDEXED_PAGES.map((p) => p.path));
    for (const query of ["hourly rate florida", "waiver alaska", "public defender wyoming", "filing fee vermont"]) {
      const pages = hrefs(query).map((href) => href.split("#")[0]!);
      expect(new Set(pages).size, query).toBe(pages.length);
      for (const page of pages) if (page.endsWith("-cost")) expect(linkable.has(page), page).toBe(true);
    }
  });
});
