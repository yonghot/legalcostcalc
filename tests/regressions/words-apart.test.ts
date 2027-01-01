import { createElement, type ReactNode } from "react";
import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import AboutPage from "@/app/about/page";
import CategoryHubPage from "@/app/category/[category]/page";
import CompareLayout from "@/app/compare/layout";
import ComparePage from "@/app/compare/page";
import DivorceHubPage from "@/app/divorce-cost-by-state/page";
import IncomeLimitsPage from "@/app/chapter-7-income-limits/page";
import SmallEstatePage from "@/app/small-estate-affidavit/page";
import EmbedIndexPage from "@/app/embed/page";
import GuidePage from "@/app/how-legal-fees-work/page";
import HomePage from "@/app/page";
import NotFound from "@/app/not-found";
import SettlementPage from "@/app/settlement-estimator/page";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import StateHubPage from "@/app/[state]/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";

const INLINE = "(?:span|strong|b|em|a|time|abbr|small|label|dfn|sup)";
/** Words that only CSS keeps apart: search engines, screen readers and a copied text read "California LegalFlorida". */
const touching = (html: string) =>
  [
    ...html
      .replace(/<(script|style|svg)\b[\s\S]*?<\/\1>|<!--[\s\S]*?-->/g, "")
      .matchAll(new RegExp(`.{0,40}[A-Za-z0-9%.,;:!?)](?:(?:<\\/${INLINE}>)*(?:<${INLINE}\\b[^>]*>)+|(?:<\\/${INLINE}>)+(?:<${INLINE}\\b[^>]*>)*)[A-Za-z0-9$(].{0,20}`, "g")),
  ].map((m) => m[0]);

const Compare = () => createElement(CompareLayout, null, createElement(ComparePage) as ReactNode);
const PAGES: [string, unknown, Record<string, string>?][] = [
  ["/", HomePage],
  ["/about", AboutPage],
  ["/compare", Compare],
  ["/divorce-cost-by-state", DivorceHubPage],
  ["/chapter-7-income-limits", IncomeLimitsPage],
  ["/small-estate-affidavit", SmallEstatePage],
  ["/embed", EmbedIndexPage],
  ["/how-legal-fees-work", GuidePage],
  ["/legal-cost-statistics", StatisticsPage],
  ["/settlement-estimator", SettlementPage],
  ["404", NotFound],
  ["/category/divorce", CategoryHubPage, { category: "divorce" }],
  ["/category/personal-injury", CategoryHubPage, { category: "personal-injury" }],
  ["/california", StateHubPage, { state: "california" }],
  ["/district-of-columbia", StateHubPage, { state: "district-of-columbia" }],
  ["/california/divorce-cost", StateCategoryPage, { state: "california", slug: "divorce-cost" }],
  ["/texas/personal-injury-cost", StateCategoryPage, { state: "texas", slug: "personal-injury-cost" }],
  ["/virginia/dui-cost", StateCategoryPage, { state: "virginia", slug: "dui-cost" }],
  ["/new-york/immigration-cost", StateCategoryPage, { state: "new-york", slug: "immigration-cost" }],
  ["/ohio/estate-planning-cost", StateCategoryPage, { state: "ohio", slug: "estate-planning-cost" }],
];

describe("words of neighbouring elements have a space between them", () => {
  it("the check sees a missing space and accepts a real one", () => {
    expect(touching("<a>Alabama</a><a>Alaska</a>")).toHaveLength(1);
    expect(touching("<span>Low</span><span>Median</span>")).toHaveLength(1);
    expect(touching("<a>Alabama</a> <a>Alaska</a>")).toEqual([]);
  });

  it.each(PAGES)("%s", async (_route, page, params) => {
    expect(touching(await renderPage(page as never, params as never))).toEqual([]);
  });
});
