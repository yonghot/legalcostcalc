import { afterEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderPage, setPathname } from "./helpers/render";
import official from "../fixtures/chapter7-median-20261201.json";
import IncomeLimitsPage from "@/app/chapter-7-income-limits/page";
import { GET as getCsv } from "@/app/chapter-7-income-limits/data.csv/route";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import { IncomeLineForm } from "@/components/calculator/income-line-form";
import { CheckLink } from "@/components/calculator/check-link";
import { INCOME_LINE_STEP, INCOME_LINES_READ_ON, INCOME_LINES_SOURCE, incomeLine } from "@/lib/constants/chapter7-income";
import { STATES } from "@/lib/constants/states";
import { formatDate } from "@/lib/content-dates";
import { forgetKept, remember } from "@/lib/hooks/use-kept";
import { isIndexable } from "@/lib/index-policy";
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
      // The largest monthly amount, in cents, that is not over the line.
      const most = Math.floor((line * 100) / 12);
      const under = compareIncome(code, 2, most / 100);
      const over = compareIncome(code, 2, (most + 1) / 100);
      expect([under.over, over.over], code).toEqual([false, true]);
      expect(under.gap + over.gap, code).toBeCloseTo(0.12, 5);
      for (const check of [under, over]) {
        expect(check.yearly, code).toBeCloseTo(check.monthly * 12, 5);
        expect(line + (check.over ? check.gap : -check.gap), code).toBeCloseTo(check.yearly, 5);
      }
    }
    expect(compareIncome("OH", 1, 5_652.5)).toMatchObject({ over: false, yearly: 67_830, gap: 0 });
    expect(compareIncome("OH", 2, 0)).toMatchObject({ over: false, yearly: 0, gap: 83_560 });
  });

  it("reads 0 as an income and refuses what is not an amount", () => {
    expect(readTypedNumber("0")).toBe(0);
    expect(readTypedNumber("$5,000.50")).toBe(5_000.5);
    for (const typed of ["", "abc", "-1", "5,00", "."]) expect(readTypedNumber(typed), typed).toBeNaN();
  });
});

describe("what the form shows", () => {
  it("says at the line, not under it, when nothing is between the two", () => {
    remember("income|check", compareIncome("OH", 1, 5_652.5));
    expect(text(form())).toContain("At the income line, a difference of $0");
  });

  it("shows cents where there are some, so the rows add up", () => {
    remember("income|check", compareIncome("OH", 2, 25_912 / 6));
    const shown = text(form());
    for (const part of ["$4,318.67 a month before taxes", "$4,318.67 times 12", "$51,824.04", "Under the income line by $31,735.96"]) expect(shown).toContain(part);
  });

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

describe("the link from a state's page", () => {
  const press = (stateCode: string) => CheckLink({ check: "income", stateCode, children: "Compare" }).props.onClick();

  it("opens the check with that state chosen", () => {
    remember("income|household", "2");
    press("OH");
    expect(text(form())).toContain(`Income line for 2 people in Ohio: ${money(LINES.Ohio![1]!)} a year`);
  });

  it("drops a result worked out for another state and keeps one for its own", () => {
    remember("income|state", "TX");
    remember("income|check", compareIncome("TX", 5, 9_000));
    press("TX");
    expect(text(form())).toContain("Your numbers: 5 people in Texas");
    press("OH");
    expect(text(form())).not.toContain("Your numbers");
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

  it("links a state's name only to a page that shows its line", async () => {
    const html = await renderPage(IncomeLimitsPage as never);
    const linked = STATES.filter((s) => isIndexable(s.code, "bankruptcy"));
    expect(linked.length).toBeGreaterThan(20);
    for (const { slug } of STATES) {
      const hrefs = html.match(new RegExp(`<tr id="${slug}"[\\s\\S]*?</tr>`))![0].match(/href="[^"]*"/g) ?? [];
      expect(hrefs, slug).toEqual(linked.some((s) => s.slug === slug) ? [`href="/${slug}/bankruptcy-cost#chapter-7-income"`] : []);
    }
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
