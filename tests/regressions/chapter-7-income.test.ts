import { afterEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderPage, setPathname } from "./helpers/render";
import official from "../fixtures/chapter7-median-20261201.json";
import IncomeLimitsPage from "@/app/chapter-7-income-limits/page";
import { GET as getCsv } from "@/app/chapter-7-income-limits/data.csv/route";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import { IncomeLineForm } from "@/components/calculator/income-line-form";
import { INCOME_LINE_STEP, INCOME_LINES_READ_ON, INCOME_LINES_SOURCE, incomeLine } from "@/lib/constants/chapter7-income";
import { STATES } from "@/lib/constants/states";
import { formatDate } from "@/lib/content-dates";
import { forgetKept, remember } from "@/lib/hooks/use-kept";
import { compareIncome } from "@/lib/utils/income-line";
import { readTypedNumber } from "@/lib/utils/settlement-estimator";

const LINES = official.states as Record<string, number[]>;
const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/\s+/g, " ");
const form = () => {
  setPathname("/chapter-7-income-limits");
  return renderToStaticMarkup(createElement(IncomeLineForm));
};

afterEach(() => forgetKept());

describe("the income lines equal the U.S. Trustee Program's table", () => {
  it("has every state and DC, all four sizes", () => {
    expect(Object.keys(LINES).sort()).toEqual(STATES.map((s) => s.name).sort());
    for (const { code, name } of STATES) expect([1, 2, 3, 4].map((n) => incomeLine(code, n)), name).toEqual(LINES[name]);
  });

  it("adds the table's step for each person above four", () => {
    expect(INCOME_LINE_STEP).toBe(official.eachPersonOverFour);
    expect(incomeLine("OH", 5)).toBe(LINES.Ohio![3]! + 11_100);
    expect(incomeLine("OH", 12)).toBe(LINES.Ohio![3]! + 8 * 11_100);
  });
});

describe("the comparison", () => {
  it("counts a year's income equal to the line as at or under, and a cent a month above as over", () => {
    for (const { code } of STATES) {
      const line = incomeLine(code, 2);
      expect(compareIncome(code, 2, line / 12), code).toMatchObject({ over: false, gap: 0 });
      // A cent a month is 12 cents a year.
      expect(compareIncome(code, 2, line / 12 + 0.01), code).toMatchObject({ over: true, gap: 1 });
    }
    expect(compareIncome("OH", 2, 0)).toMatchObject({ over: false, yearly: 0, gap: 83_560 });
  });

  it("reads 0 as an income and refuses what is not an amount", () => {
    expect(readTypedNumber("0")).toBe(0);
    expect(readTypedNumber("$5,000.50")).toBe(5_000.5);
    for (const typed of ["", "abc", "-1", "5,00", "."]) expect(readTypedNumber(typed), typed).toBeNaN();
  });
});

describe("what the form shows", () => {
  it("before agreement is only the example, marked, with no copy link", () => {
    const html = form();
    expect(text(html)).toContain("Example: 2 people in Ohio, $5,000 a month before taxes");
    expect(text(html)).not.toMatch(/Your numbers|Copy link/);
    expect(html).not.toMatch(/<input[^>]*type="checkbox"[^>]*\schecked/);
    expect(text(html)).toContain("The income line shows here once both are chosen.");
  });

  it("keeps entries and the result for the visit, and empties them when the data is cleared", () => {
    remember("income|state", "TX");
    remember("income|household", "5");
    remember("income|monthly", "0");
    remember("income|check", compareIncome("TX", 5, 0));
    const kept = form();
    expect(text(kept)).toContain(`Income line for 5 people in Texas: ${money(LINES.Texas![3]! + 11_100)} a year`);
    expect(text(kept)).toContain("Your numbers: 5 people in Texas, $0 a month before taxes");
    expect(kept).toContain('value="0"');
    forgetKept();
    expect(text(form())).not.toMatch(/Texas:|Your numbers/);
  });
});

describe("/chapter-7-income-limits", () => {
  it("lists every state's four lines under the state's own id, with the source and the day read", async () => {
    const html = await renderPage(IncomeLimitsPage as never);
    for (const { name, slug } of STATES) {
      const row = html.match(new RegExp(`<tr id="${slug}"[\\s\\S]*?</tr>`))?.[0] ?? "";
      expect(text(row).match(/\$[\d,]+/g), name).toEqual(LINES[name]!.map(money));
    }
    expect(html).toContain(`href="${INCOME_LINES_SOURCE.url}"`);
    expect(text(html)).toContain(`Read ${formatDate(INCOME_LINES_READ_ON, "day")}`);
  });

  it("downloads the same figures as a CSV file", async () => {
    const rows = (await (await getCsv()).text()).trim().split(/\r?\n/).slice(1);
    expect(rows).toHaveLength(51);
    for (const [name, lines] of Object.entries(LINES)) {
      const row = rows.find((r) => r.replace(/"/g, "").startsWith(`${name},`))!;
      expect(row.replace(/"/g, "").split(",").slice(1, 6), name).toEqual([...lines, 11_100].map(String));
      expect(row).toContain(INCOME_LINES_SOURCE.url);
      expect(row).toContain(INCOME_LINES_READ_ON);
    }
  });
});

describe("the income line on a state's bankruptcy page", () => {
  it.each(["ohio", "texas", "mississippi", "district-of-columbia", "vermont"])("%s", async (state) => {
    const { name } = STATES.find((s) => s.slug === state)!;
    const html = await renderPage(StateCategoryPage, { state, slug: "bankruptcy-cost" });
    const section = html.match(/<section[^>]*id="chapter-7-income"[\s\S]*?<\/section>/)![0];
    expect(text(section)).toContain("The income line for Chapter 7 in");
    expect(text(section).match(/\$[\d,]+/g)).toEqual([...LINES[name]!, 11_100].map(money));
    expect(section).toContain('href="/chapter-7-income-limits"');
    expect(section).toContain(`href="${INCOME_LINES_SOURCE.url}"`);
    expect(text(section)).toContain(`Read ${formatDate(INCOME_LINES_READ_ON, "day")}`);
  });
});
