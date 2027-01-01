import { afterEach, describe, expect, it } from "vitest";
import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { renderPage, setPathname } from "./helpers/render";
import read from "../../docs/verification/small-estate-2027-01.json";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import StateHubPage from "@/app/[state]/page";
import SmallEstatePage from "@/app/small-estate-affidavit/page";
import { GET as getCsv } from "@/app/small-estate-affidavit/data.csv/route";
import { CheckLink } from "@/components/calculator/check-link";
import { SmallEstateForm } from "@/components/calculator/small-estate-form";
import facts from "@/data/state-facts.json";
import { STATE_MAP, STATES } from "@/lib/constants/states";
import { forgetKept, remember } from "@/lib/hooks/use-kept";
import { isIndexable } from "@/lib/index-policy";
import { SMALL_ESTATES, smallEstateChoices, smallEstateOf, smallEstateSpread } from "@/lib/services/small-estate-service";
import { estateAnswer } from "@/lib/small-estate-answer";
import { joinList, proseState } from "@/lib/utils/format";
import { checkEstate, type EstateEntries } from "@/lib/utils/small-estate";

const TODAY = "2027-01-02";
const PROBATE = "Regular probate in the state's court.";
const money = (n: number) => `$${n.toLocaleString("en-US")}`;
const nameOf = (code: string) => proseState(STATE_MAP.get(code)!.name);
const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&#x27;/g, "'")
    .replace(/&amp;/g, "&")
    .replace(/[\s\u00a0]+/g, " ");
const form = () => {
  setPathname("/small-estate-affidavit");
  return renderToStaticMarkup(createElement(SmallEstateForm, { rules: smallEstateChoices() }));
};
const entries = (more: Partial<EstateEntries> = {}): EstateEntries => ({
  value: 40_000,
  death: "2026-11-20",
  house: false,
  will: false,
  spouse: false,
  ...more,
});
const answer = (code: string, more: Partial<EstateEntries> = {}) => {
  const rule = smallEstateOf(code);
  return estateAnswer(rule, checkEstate(rule, entries(more), TODAY));
};

afterEach(() => forgetKept());

describe("the limits", () => {
  const limitFacts = facts.filter((fact) => fact.id === "small-estate-limit");

  it("stand in every state's fact too, and nowhere without one", () => {
    const confirmed = SMALL_ESTATES.filter((rule) => rule.confirmed).map((rule) => rule.state);
    expect(limitFacts.map((fact) => fact.state).sort()).toEqual(confirmed.sort());
    expect(limitFacts).toHaveLength(48);
    for (const fact of limitFacts) {
      const { limit } = smallEstateOf(fact.state);
      if (limit === null) expect(fact.amount, fact.state).toBeNull();
      else expect(JSON.stringify(fact), fact.state).toContain(money(limit));
    }
  });

  it("say in the state's fact that a house closes the route wherever the table does", () => {
    const closed = SMALL_ESTATES.filter((rule) => rule.house === "barred").map((rule) => rule.state);
    expect(closed.length).toBeGreaterThan(10);
    const words = (code: string) => limitFacts.filter((fact) => fact.state === code).map((fact) => [fact.summary, ...fact.exceptions].join(" "))[0]!;
    const CLOSES = /\b(?:no|without|closes|includ\w+|own\w*)\b[^.]*(?:real estate|real property|house or land)|house or land[^.]*closes/i;
    expect(closed.filter((code) => !CLOSES.test(words(code)))).toEqual([]);
  });

  it("equal what the readers took from the official pages", () => {
    expect(read.map((row) => row.state).sort()).toEqual(STATES.map((s) => s.code).sort());
    for (const row of read) {
      const rule = smallEstateOf(row.state);
      // Maine's court page would not open for the second reader; its sheet saved in December proves the limit.
      if (row.state !== "ME") expect(rule.limit, row.state).toBe(row.limit ?? null);
      expect(rule.sources.length, row.state).toBeGreaterThan(0);
    }
  });
});

describe("the answer", () => {
  const cases = [
    entries(),
    entries({ value: 10_000, house: true }),
    entries({ value: 10_000, will: true }),
    entries({ value: 900_000, house: true, will: true }),
    entries({ value: 60_000, death: "2027-01-01" }),
    entries({ value: 20_000, death: "1999-05-05" }),
  ];
  const FIGURE =
    /^(?:\$[\d,]+(?:\.\d\d)?|\d+ days?|Ends today|No dollar limit|Not confirmed|Only without a (?:will|house or land)|Not with both a will and a house)$/;

  it("is one figure in every state, never a verdict on the person, and a closed route names what is left", () => {
    for (const rule of SMALL_ESTATES) {
      for (const e of cases) {
        const shown = estateAnswer(rule, checkEstate(rule, e, TODAY));
        expect(shown.figure, rule.state).toMatch(FIGURE);
        const words = [shown.label, ...shown.notes, ...shown.rows.map((row) => row.text), ...(shown.ways ?? [])].join(" ");
        expect(words, rule.state).not.toMatch(/\b(?:[Yy]ou|[Bb]est|[Cc]heapest|undefined|null|NaN)\b/);
        const names = shown.rows.map((row) => row.name);
        if (shown.ways) expect(shown.ways.at(-1), rule.state).toBe(PROBATE);
        else expect(names, rule.state).toEqual(expect.arrayContaining(["Limit", "Wait", "Where it goes", "Court fee"]));
      }
    }
  });

  it("leaves out another route whose own limit the estate is over", () => {
    expect(answer("IA", { value: 150_000 }).ways![0]).toContain("$200,000");
    expect(answer("IA", { value: 200_000.01 }).ways).toEqual([PROBATE]);
    expect(answer("OH", { value: 42_000 }).ways).toHaveLength(2);
    expect(answer("OH", { value: 46_000 }).ways).toEqual([PROBATE]);
    expect(SMALL_ESTATES.flatMap((rule) => rule.other.filter((way) => way.most !== null)).length).toBeGreaterThan(8);
  });

  it("says that a house closes the route even to a visitor who entered none, since one left to a co-owner may count", () => {
    const row = (code: string) => answer(code, { value: 10_000 }).rows.find(({ name }) => name === "House or land")?.text;
    const closed = SMALL_ESTATES.filter((rule) => rule.house === "barred").map((rule) => rule.state);
    expect(closed.filter((code) => !/^Closes this route\. \S/.test(row(code) ?? ""))).toEqual([]);
    expect(row("RI")).toContain("owned no real estate at the time of death");
    expect(row("AZ")).toBeUndefined();
  });

  it("does not say yes to a will where the law names family members only", async () => {
    expect(SMALL_ESTATES.filter((rule) => rule.will === "unnamed").map((rule) => rule.state)).toEqual(["MS"]);
    const line = text((await renderPage(SmallEstatePage as never)).match(/<tbody id="mississippi"[\s\S]*?<\/tbody>/)![0]);
    expect(line).toContain("With a will Not named in the law");
    expect(answer("MS", { will: true }).rows.find(({ name }) => name === "Will")?.text).toContain("does not mention a will");
  });

  it("keeps the limit that held on the day of the death", () => {
    expect(answer("CA", { value: 200_000, death: "2025-03-31" })).toMatchObject({ label: "Over the limit by", figure: "$15,500" });
    expect(answer("CA", { value: 200_000, death: "2025-04-01" })).toMatchObject({ label: "Under the limit by", figure: "$8,850" });
    const early = answer("MI", { value: 50_000, death: "2027-01-02" });
    expect(early.label).toContain("the limit for a death in 2026");
    expect(early.notes[0]).toContain("was not on the official page yet");
  });
});

describe("what the form shows", () => {
  it("before a press is only the example, marked, with no copy link", () => {
    const html = form();
    expect(text(html)).toContain("Example: Arizona, $60,000, a death on November 20, 2026, no house or land, a will");
    expect(text(html)).toContain("Under the limit by $140,000");
    expect(text(html)).not.toMatch(/Your entries|Copy link/);
    expect(html).not.toMatch(/<input[^>]*type="(?:checkbox|radio)"[^>]*\schecked/);
    remember("estate|value", "5,000");
    expect(text(form())).toContain("Example, not your entries:");
  });

  it("asks about a spouse only where a spouse has a limit of their own", () => {
    const asked = SMALL_ESTATES.filter((rule) => {
      remember("estate|state", rule.state);
      return /<input[^>]*id="estate-spouse"/.test(form());
    });
    expect(asked.map((rule) => rule.state)).toEqual(SMALL_ESTATES.filter((rule) => rule.spouse).map((rule) => rule.state));
    expect(asked).toHaveLength(4);
  });

  it("keeps entries and the result for the visit, and empties them when the data is cleared", () => {
    remember("estate|state", "TX");
    remember("estate|value", "60,000");
    remember("estate|check", checkEstate(smallEstateOf("TX"), entries({ value: 60_000, death: "2026-12-20" }), TODAY));
    const shown = text(form());
    expect(shown).toContain("Limit: $75,000. Wait: 30 days after the death.");
    expect(shown).toContain("Your entries: Texas, $60,000, a death on December 20, 2026, no house or land, no will");
    expect(shown).toContain("Under the limit. Still to wait 17 days");
    forgetKept();
    expect(text(form())).not.toMatch(/Texas,|Your entries/);
  });

  it("opens from a state's page with that state chosen and drops another state's result", () => {
    const press = (stateCode: string) => CheckLink({ check: "estate", stateCode, children: "Check" }).props.onClick();
    remember("estate|state", "TX");
    remember("estate|check", checkEstate(smallEstateOf("TX"), entries(), TODAY));
    press("TX");
    expect(text(form())).toContain("Your entries: Texas");
    press("OH");
    expect(text(form())).not.toContain("Your entries");
    expect(text(form())).toContain("Limit: $35,000, or $100,000 when all goes to the spouse.");
  });
});

describe("/small-estate-affidavit", () => {
  it("gives every state its limit, wait, form and sources under the state's own id", async () => {
    const html = await renderPage(SmallEstatePage as never);
    for (const rule of SMALL_ESTATES) {
      const { slug } = STATE_MAP.get(rule.state)!;
      const block = html.match(new RegExp(`<tbody id="${slug}"[\\s\\S]*?</tbody>`))?.[0] ?? "";
      for (const part of [rule.route, rule.limitText, rule.waitText, rule.houseShort]) expect(text(block), rule.state).toContain(part);
      const links = [...block.matchAll(/href="([^"]+)"/g)].map((m) => m[1]!.replace(/&amp;/g, "&").replace(/&#x27;/g, "'"));
      const outside = [...rule.sources.map((s) => s.url), ...(rule.form ? [rule.form.url] : [])];
      expect(links, rule.state).toEqual(expect.arrayContaining(outside));
      const own = isIndexable(rule.state, "estate-planning") ? "/estate-planning-cost" : rule.confirmed ? "#small-estate-limit" : "";
      expect(links[0], rule.state).toBe(`/${slug}${own}`);
    }
  });

  it("opens with the lowest, the highest and the states without a limit, as the table has them", async () => {
    const { lowest, highest, unlimited, usualWait } = smallEstateSpread();
    const limits = SMALL_ESTATES.flatMap((rule) => rule.limit ?? []);
    expect([lowest.limit, highest.limit]).toEqual([Math.min(...limits), Math.max(...limits)]);
    expect(limits.filter((limit) => limit === lowest.limit || limit === highest.limit)).toHaveLength(2);
    expect(SMALL_ESTATES.filter((rule) => rule.wait === usualWait.days)).toHaveLength(usualWait.places);
    const shown = text(await renderPage(SmallEstatePage as never));
    const range = `from ${money(lowest.limit!)} in ${nameOf(lowest.state)} to ${money(highest.limit!)} in ${nameOf(highest.state)}`;
    expect(shown).toContain(`${range}; ${unlimited.join(" and ")} set none`);
    const waiting = (days: number) => SMALL_ESTATES.filter((rule) => rule.wait === days).map((rule) => rule.state);
    const most = Math.max(...SMALL_ESTATES.flatMap((rule) => rule.wait ?? []));
    expect(waiting(0)).not.toContain("DC");
    const atOnce = waiting(0).filter((state) => state !== "IL");
    expect(shown).toContain(`; ${atOnce.length} states let the form go in right away, and ${joinList(waiting(most).map(nameOf))} ask for ${most} days.`);
  });

  it("downloads the same figures as a CSV file", async () => {
    const rows = (await (await getCsv()).text()).trim().split(/\r?\n/).slice(1);
    expect(rows).toHaveLength(51);
    for (const rule of SMALL_ESTATES) {
      const row = rows.find((r) => r.replace(/"/g, "").startsWith(`${STATE_MAP.get(rule.state)!.name},`))!;
      expect(row, rule.state).toContain(rule.limitText);
      expect(row, rule.state).toContain(rule.sources[0]!.url);
    }
  });
});

describe("the link under a state's small estate limit", () => {
  const LINK = /<a[^>]*href="\/small-estate-affidavit"[^>]*>Check the limit/;

  it.each(["alabama", "texas", "north-carolina", "district-of-columbia"])("/%s", async (state) => {
    const rule = smallEstateOf(STATES.find((s) => s.slug === state)!.code);
    const html = await renderPage(StateHubPage, { state });
    expect(text(html).includes(`for a small estate in ${nameOf(rule.state)}.`)).toBe(rule.confirmed);
    expect(LINK.test(html)).toBe(rule.confirmed);
  });

  it.each(["maryland", "michigan"])("/%s/estate-planning-cost", async (state) => {
    expect(await renderPage(StateCategoryPage, { state, slug: "estate-planning-cost" })).toMatch(LINK);
  });
});
