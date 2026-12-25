import { readFileSync } from "node:fs";
import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import DivorceByStatePage from "@/app/divorce-cost-by-state/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";

describe("the cost table of a state and matter page on a phone", () => {
  it("stacks each case's figures under its name instead of scrolling sideways", async () => {
    const html = await renderPage(StateCategoryPage, { state: "california", slug: "divorce-cost" });
    const table = html.match(/<table[\s\S]*?<\/table>/g)!.find((t) => t.includes("by case, median"))!;
    expect(table).not.toMatch(/min-w-\[|<table[^>]*\smin-w-/);
    expect(table.match(/<th\b[^>]*scope="row"/g)).toHaveLength(3);
    for (const word of ["Range $", "Typical duration:", "Attorney rate:"]) expect(table.split(word).length - 1, word).toBe(3);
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

  it("the two tables headed by the state's name put their other figures under the name on a phone", async () => {
    const html = await renderPage(StateCategoryPage, { state: "massachusetts", slug: "criminal-defense-cost" });
    const tables = html.match(/<table[\s\S]*?<\/table>/g)!.filter((t) => /either side of Massachusetts<|by tier, against/.test(t));
    expect(tables).toHaveLength(3);
    for (const table of [tables[0]!, tables[2]!]) {
      expect(table).not.toMatch(/min-w-\[|<table[^>]*\smin-w-/);
      expect(table).toMatch(/<span class="block md:hidden">/);
      expect(table).toMatch(/<td class="hidden [^"]*md:table-cell/);
    }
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
    const named = (row: string) => [...row.matchAll(/<span class="[^"]*md:hidden">([^<]+)<\/span>/g)].map((m) => m[1]!);
    for (const row of rows) expect([...columns.slice(0, 2), ...named(row)]).toEqual(columns);
    expect(table.slice(0, table.indexOf("<tbody")).match(/<th\b[^>]*class="[^"]*\bhidden\b/g)).toHaveLength(4);
  });
});

describe("the state list on /divorce-cost-by-state on a phone", () => {
  it("shows both costs beside the state under column names, and names the two court facts", async () => {
    const html = await renderPage(DivorceByStatePage as never);
    const table = html.match(/<table[\s\S]*?<\/table>/g)!.find((t) => t.includes("Residency requirement"))!;
    const heads = [...table.matchAll(/<th\b[^>]*class="([^"]*)"[^>]*>([^<]*)</g)].map((m) => [m[2]!.trim(), /\bhidden\b/.test(m[1]!)]);
    expect(heads).toEqual([["State", false], ["Uncontested (median)", false], ["Contested (median)", false], ["Court filing fee", true], ["Residency requirement", true]]);
    const rows = table.slice(table.indexOf("<tbody")).match(/<tr\b[\s\S]*?<\/tr>/g)!;
    expect(rows).toHaveLength(51);
    let once = 0;
    for (const row of rows) {
      const named = [...row.matchAll(/<span class="[^"]*md:hidden">([^<]+):<\/span>/g)].map((m) => m[1]);
      const both = row.match(/Not verified/g)?.length === 2;
      expect(named).toEqual([both ? "Court filing fee and residency requirement" : "Court filing fee", "Residency requirement"]);
      expect(/<td[^>]*max-md:hidden/.test(row)).toBe(both);
      if (both) once++;
    }
    expect(once).toBeGreaterThan(0);
  });
});

describe("the calculator of a state and matter page", () => {
  it("stands directly under the title, ahead of every section", async () => {
    const html = await renderPage(StateCategoryPage, { state: "texas", slug: "personal-injury-cost" });
    expect(html.split('id="calculator"')).toHaveLength(2);
    const calculator = html.indexOf('id="calculator"');
    expect(calculator).toBeGreaterThan(html.indexOf("</h1>"));
    expect(calculator).toBeLessThan(html.indexOf("<h2"));
    const list = html.indexOf('id="category"');
    expect(list).toBeGreaterThan(calculator);
    expect(list).toBeLessThan(html.indexOf('id="case-costs"'));
  });
});
