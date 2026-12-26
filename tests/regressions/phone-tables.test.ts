import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import DivorceByStatePage from "@/app/divorce-cost-by-state/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";

describe("the state tables on a phone", () => {
  it("/legal-cost-statistics has no table with columns: each figure is a line of its own", async () => {
    const html = await renderPage(StatisticsPage as never);
    expect(html).not.toMatch(/<thead|<table[^>]*min-w-/);
  });

  it("/divorce-cost-by-state stacks each state as a block with every figure under its column's name", async () => {
    const html = await renderPage(DivorceByStatePage as never);
    const table = html.match(/<table[\s\S]*?<\/table>/g)!.find((t) => t.includes("<thead"))!;
    expect(table).not.toMatch(/<table[^>]*min-w-/);
    const columns = [...table.matchAll(/<th\b[^>]*scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1]!.replace(/<[^>]*>/g, "").trim());
    const rows = table.slice(table.indexOf("<tbody")).match(/<tr\b[\s\S]*?<\/tr>/g)!;
    expect(rows).toHaveLength(51);
    for (const row of rows) {
      const named = [...row.matchAll(/<span class="block [^"]*md:hidden">([^<]+)<\/span>/g)].map((m) => m[1]!);
      expect(named).toEqual(columns.slice(1));
    }
  });
});

describe("folded sections", () => {
  it("the quoted court text shows that it opens", () => {
    const code = readFileSync("src/components/seo/divorce-fact-cell.tsx", "utf8");
    expect(code).toContain('<details className="group">');
    expect(code).toMatch(/Read the quoted text\s*<ChevronDown[^>]*group-open:rotate-180/);
  });
});

describe("the calculator of a state and matter page", () => {
  it("stands directly under the title, ahead of every section", async () => {
    const html = await renderPage(StateCategoryPage, { state: "texas", slug: "personal-injury-cost" });
    expect(html.split('id="calculator"')).toHaveLength(2);
    const calculator = html.indexOf('id="calculator"');
    expect(calculator).toBeGreaterThan(html.indexOf("</h1>"));
    expect(calculator).toBeLessThan(html.indexOf("<h2"));
  });
});
