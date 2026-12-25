import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";

describe("the cost table of a state and matter page on a phone", () => {
  it("shows every column under its name instead of scrolling sideways", async () => {
    const html = await renderPage(StateCategoryPage, { state: "california", slug: "divorce-cost" });
    const table = html.match(/<table[\s\S]*?<\/table>/g)!.find((t) => t.includes("Typical Duration"))!;
    expect(table).not.toMatch(/<table[^>]*\smin-w-/);
    const columns = [...table.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1]!.replace(/<[^>]*>/g, "").trim());
    expect(columns).toHaveLength(5);
    const rows = [...table.matchAll(/<tbody[^>]*>([\s\S]*?)<\/tbody>/g)][0]![1]!.match(/<tr\b[\s\S]*?<\/tr>/g)!;
    expect(rows.length).toBeGreaterThan(0);
    for (const row of rows) {
      expect(row).toContain("max-sm:grid");
      expect([...row.matchAll(/data-label="([^"]+)"/g)].map((m) => m[1])).toEqual(columns.slice(1));
      expect(row.match(/max-sm:before:content-\[attr\(data-label\)\]/g)).toHaveLength(columns.length - 1);
    }
  });

  it("names all eight figures of the matter-type table too", async () => {
    const html = await renderPage(StateCategoryPage, { state: "alabama", slug: "criminal-defense-cost" });
    const table = html.match(/<table[\s\S]*?<\/table>/g)!.find((t) => t.includes("Alabama by matter type"))!;
    const columns = [...table.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1]!.replace(/<[^>]*>/g, "").trim());
    expect(columns).toHaveLength(8);
    const rows = table.slice(table.indexOf("<tbody")).match(/<tr\b[\s\S]*?<\/tr>/g)!;
    expect(rows).toHaveLength(8);
    for (const row of rows) expect([...row.matchAll(/data-label="([^"]+)"/g)].map((m) => m[1])).toEqual(columns.slice(1));
  });

  it("the two tables headed by the state's name use smaller text on a 320px phone", async () => {
    const html = await renderPage(StateCategoryPage, { state: "massachusetts", slug: "criminal-defense-cost" });
    const tables = html.match(/<table[\s\S]*?<\/table>/g)!.filter((t) => /either side of Massachusetts<|by tier, against/.test(t));
    expect(tables.map((t) => /^<table[^>]*max-\[360px\]:text-xs/.test(t))).toEqual([true, false, true]);
  });

  it.each(["answer-block", "state-cost-analysis"])("%s keeps its table roles where the layout is a grid", (file) => {
    const code = readFileSync(`src/components/seo/${file}.tsx`, "utf8");
    for (const role of ["table", "rowgroup", "row", "columnheader", "cell"]) expect(code, role).toContain(`role="${role}"`);
  });
});

describe("folded sections", () => {
  it("the quoted court text shows that it opens", () => {
    const code = readFileSync("src/components/seo/divorce-fact-cell.tsx", "utf8");
    expect(code).toContain('<details className="group">');
    expect(code).toMatch(/Read the quoted text\s*<ChevronDown[^>]*group-open:rotate-180/);
  });
});

describe("the state ranking on /legal-cost-statistics on a phone", () => {
  it("names every figure instead of hiding the last three columns", async () => {
    const html = await renderPage(StatisticsPage as never);
    const table = html.match(/<table[\s\S]*?<\/table>/g)!.find((t) => t.includes("Highest-Cost State"))!;
    const columns = [...table.matchAll(/<th\b[^>]*>([\s\S]*?)<\/th>/g)].map((m) => m[1]!.replace(/<[^>]*>/g, "").trim());
    expect(columns).toHaveLength(6);
    const rows = table.slice(table.indexOf("<tbody")).match(/<tr\b[\s\S]*?<\/tr>/g)!;
    expect(rows).toHaveLength(8);
    for (const row of rows) expect([...row.matchAll(/<span class="block [^"]*md:hidden">([^<]+)<\/span>/g)].map((m) => m[1])).toEqual(columns.slice(1));
  });
});

describe("the calculator of a state and matter page", () => {
  it("is one tap from the title: the button above the answer leads to it", async () => {
    const html = await renderPage(StateCategoryPage, { state: "texas", slug: "personal-injury-cost" });
    expect(html.split('id="calculator"')).toHaveLength(2);
    const link = html.indexOf('href="#calculator"');
    expect(link).toBeGreaterThan(html.indexOf("</h1>"));
    expect(link).toBeLessThan(html.indexOf("<h2"));
    const section = html.slice(html.indexOf('id="calculator"'));
    expect(section.indexOf('id="category"')).toBeGreaterThan(0);
    expect(section.indexOf('id="category"')).toBeLessThan(section.indexOf("</section>"));
  });
});
