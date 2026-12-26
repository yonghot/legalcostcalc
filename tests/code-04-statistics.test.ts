import { describe, expect, it } from "vitest";
import { renderPage } from "./regressions/helpers/render";
import StatisticsPage from "@/app/legal-cost-statistics/page";
import { GET as getJson } from "@/app/legal-cost-statistics/data.json/route";
import { GET as getCsv } from "@/app/legal-cost-statistics/data.csv/route";
import sitemap from "@/app/sitemap";
import { STAT_FIGURES, buildStatistics, statisticsRows } from "@/lib/seo/statistics";
import { factsByState } from "@/lib/services/official-facts-service";
import { STATES } from "@/lib/constants/states";

const COLUMNS = [
  "state_code", "state", "figure", "place", "amount", "summary", "exceptions",
  "upcoming_date", "upcoming_change", "source_name", "source_url", "date_read",
];

/** Commas, quotes and line ends inside quotes stay in their cell. */
function parseCsv(csv: string): string[][] {
  const rows: string[][] = [[]];
  for (const [, cell, end] of csv.matchAll(/("(?:[^"]|"")*"|[^,\n]*)(,|\n)/g)) {
    rows.at(-1)!.push(cell!.startsWith('"') ? cell!.slice(1, -1).replace(/""/g, '"') : cell!);
    if (end === "\n") rows.push([]);
  }
  return rows.slice(0, -1);
}

describe("the statistics page and its files hold official figures only", () => {
  it("every row has a source link and the day it was read", () => {
    const rows = statisticsRows();
    expect(rows.length).toBeGreaterThan(100);
    for (const row of rows) {
      expect(Object.keys(row)).toEqual(COLUMNS);
      expect(row.source_url, `${row.state} ${row.figure}`).toMatch(/^https?:\/\//);
      expect(row.date_read, `${row.state} ${row.figure}`).toMatch(/^\d{4}-\d{2}-\d{2}$/);
      expect(row.summary).not.toBe("");
      expect(row.source_url).not.toMatch(/nolo|alllaw|findlaw|legalzoom|avvo|thumbtack/i);
    }
  });

  it("every state is either shown with a figure or named as having no figure yet", () => {
    for (const table of buildStatistics()) {
      expect(table.states.length, table.id).toBeGreaterThan(0);
      expect(table.states.length + table.notRead.length, table.id).toBe(STATES.length);
      expect(table.states.length, table.id).toBe(factsByState(table.key).size);
    }
  });

  it("CSV and JSON carry the same rows, and no lawyer rate or modeled total", async () => {
    const [header, ...lines] = parseCsv(await (await getCsv()).text());
    const json = (await (await getJson()).json()) as { rows: Record<string, string>[] };
    expect(header).toEqual(COLUMNS);
    expect(json.rows).toEqual(statisticsRows());
    expect(lines).toEqual(json.rows.map((row) => Object.values(row)));
    // A quoted official condition may name a median income; the site's own words and figures may not.
    const ownWords = { ...json, rows: json.rows.map((row) => ({ ...row, summary: "", exceptions: "" })) };
    expect(JSON.stringify(ownWords)).not.toMatch(/median|clio|hourly_rate/i);
  });

  it("the page shows one figure open at a time, with every state's sentence and no wide table", async () => {
    const html = await renderPage(StatisticsPage);
    const details = html.match(/<details [^>]*name="figure"[^>]*>/g) ?? [];
    expect(details).toHaveLength(STAT_FIGURES.length);
    expect(details.filter((tag) => /\sopen=""/.test(tag))).toHaveLength(1);
    for (const figure of STAT_FIGURES) expect(html).toContain(`id="${figure.id}"`);
    expect(html).not.toMatch(/overflow-x-auto|\bmin-w-\[|\/charts\//);
  });

  it("the Dataset JSON-LD describes exactly the figures of the files", async () => {
    const html = await renderPage(StatisticsPage);
    const dataset = [...html.matchAll(/<script type="application\/ld\+json"[^>]*>([\s\S]*?)<\/script>/g)]
      .map((m) => JSON.parse(m[1]!) as { "@type"?: string; variableMeasured?: Array<{ name: string; value?: number }> })
      .find((node) => node["@type"] === "Dataset")!;
    expect(dataset.variableMeasured!.map((v) => v.name)).toEqual(STAT_FIGURES.map((f) => f.label));
    for (const variable of dataset.variableMeasured!) expect(variable.value).toBeUndefined();
  });

  it("is in the sitemap", () => {
    expect(sitemap().some((entry) => entry.url.endsWith("/legal-cost-statistics"))).toBe(true);
  });
});
