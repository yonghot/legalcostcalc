import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { renderPage } from "./helpers/render";
import StateHubPage from "@/app/[state]/page";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import CategoryHubPage from "@/app/category/[category]/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";
import { statisticsRows } from "@/lib/seo/statistics";
import { findAllFacts } from "@/lib/repositories/official-facts-repository";
import { datedAmount } from "@/lib/utils/dated-amount";

const text = (html: string) =>
  html
    .replace(/<(script|style)\b[\s\S]*?<\/\1>/gi, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");

const both = (before: string, after: string, date: string) => `${before} before ${date}; ${after} from then`;
const pair = (state: string, slug: string) => () => renderPage(StateCategoryPage, { state, slug });
const hub = (state: string) => () => renderPage(StateHubPage, { state });
const matter = (category: string) => () => renderPage(CategoryHubPage, { category });
const statistics = () => renderPage(StatisticsPage as never);

const SURFACES: Array<[string, () => Promise<string>, string[]]> = [
  ["a state page", hub("utah"), [both("$20,000", "$25,000", "January 1, 2030")]],
  ["another state page", hub("new-mexico"), [both("$32,000", "$34,000", "January 1, 2029")]],
  ["the statistics tables", statistics, [both("$20,000", "$25,000", "January 1, 2030")]],
  ["a matter's table of states", matter("bankruptcy"), [both("$18,800", "$20,475", "April 1, 2027")]],
  ["a state's bankruptcy page", pair("alabama", "bankruptcy-cost"), [both("$18,800", "$20,475", "April 1, 2027")]],
  ["a court fee row and its FAQ answer", pair("tennessee", "personal-injury-cost"), [both("$300", "$325", "January 1, 2028")]],
];

// Pages are built once: the build may fall on either side of a change, and the reader on either side too.
describe.each(["2027-01-05T12:00:00Z", "2027-04-02T12:00:00Z"])("dated figures on %s", (day) => {
  beforeEach(() => {
    vi.useFakeTimers({ toFake: ["Date"] });
    vi.setSystemTime(new Date(day));
  });
  afterEach(() => {
    vi.useRealTimers();
  });

  it.each(SURFACES)("%s shows both amounts with the date", async (_name, render, expected) => {
    const words = text(await render());
    for (const sentence of expected) expect(words).toContain(sentence);
  });

  it("the downloads carry both amounts in the amount column", () => {
    const row = statisticsRows().find((r) => r.state_code === "UT" && r.figure === "small-claims-limit")!;
    expect(row.amount).toBe(both("$20,000", "$25,000", "January 1, 2030"));
  });
});

describe("rules that began on January 1, 2027", () => {
  it("are no longer shown as coming", () => {
    const late = findAllFacts().filter((fact) => fact.upcoming && fact.upcoming.date <= "2027-01-01");
    expect(late.map((fact) => `${fact.state}/${fact.id}`)).toEqual([]);
  });

  it.each([
    ["california", "bankruptcy-cost", ["$5,200 to $12,700", "$12,300, $18,500 and $520"]],
    ["missouri", "bankruptcy-cost", ["$40,000 from January 1, 2027 ($15,000 before that day)", "$5,000 from January 1, 2027 ($3,000 before that day)"]],
    ["district-of-columbia", "dui-cost", ["DMV revokes the license for 1 year"]],
    ["tennessee", "personal-injury-cost", ["$300 standard filing fee for an injury case in 2027"]],
  ] as const)("lead on %s/%s", async (state, slug, expected) => {
    const words = text(await pair(state, slug)());
    for (const sentence of expected) expect(words).toContain(sentence);
  });
});

describe("the figure from the date on", () => {
  const changing = findAllFacts().filter((fact) => fact.upcoming?.amount);

  it("is one the change sentence states", () => {
    expect(changing.length).toBeGreaterThanOrEqual(8);
    for (const fact of changing) {
      expect(fact.amount, fact.state + fact.id).toBeTruthy();
      for (const number of fact.upcoming!.amount!.match(/[\d,]*\d/g) ?? []) expect(fact.upcoming!.change, fact.state + fact.id).toContain(number);
    }
  });

  it("is added to nothing when the fact has none", () => {
    expect(datedAmount({ amount: "$350", upcoming: null })).toBe("$350");
    expect(datedAmount({ amount: "$350", upcoming: { date: "2027-01-01" } })).toBe("$350");
    expect(datedAmount({ amount: null, upcoming: { date: "2027-01-01", amount: "$400" } })).toBeNull();
  });
});
