import { describe, expect, it } from "vitest";
import { feeRow } from "@/lib/fee-lines";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { renderPage } from "./helpers/render";
import DivorceCostByStatePage, { generateMetadata as divorceMetadata } from "@/app/divorce-cost-by-state/page";
import StateHubPage from "@/app/[state]/page";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import { DivorceFactCell } from "@/components/seo/divorce-fact-cell";
import { STATES } from "@/lib/constants/states";
import facts from "@/data/divorce-court-facts.json";
import { getFamilyDate, formatDate } from "@/lib/content-dates";
import dateEvidence from "../../docs/verification/content-dates.json";
import { divorceFactCounts } from "@/lib/services/divorce-court-facts-service";
import { findVerifiedFee, verifiedFeeLine } from "@/lib/verified-fees";

type Raw = {
  status: string;
  summary?: string;
  text?: string;
  sources?: Array<{ citation: string; url: string }>;
  checkedOn?: string;
};
const DATA = facts as unknown as Record<string, { filingFee: Raw; residency: Raw }>;
const KINDS = ["filingFee", "residency"] as const;
const READ_DAYS = ["2026-11-22", "2026-12-23"];
const PAGE_DATE = "2026-12-25";
const RECORD = JSON.parse(
  readFileSync(join(process.cwd(), "docs/verification/divorce-court-facts-2026-12-23.json"), "utf8"),
) as Array<{ state: string; fact: string; url: string; quote: string; checkedOn: string }>;

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
const plain = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

// Official state hosts outside .gov/.us: Kansas and Maine legislatures, the South Carolina judicial branch, the Tennessee Secretary of State's acts server.
const OFFICIAL_EXTRA = new Set([
  "www.ksrevisor.org",
  "www.mainelegislature.org",
  "www.sccourts.org",
  "publications.tnsosfiles.com",
]);
const isOfficialHost = (url: string): boolean => {
  const u = new URL(url);
  return u.protocol === "https:" && (/\.(gov|us)$/.test(u.hostname) || OFFICIAL_EXTRA.has(u.hostname));
};
const quoteSupports = (text: string, ...quotes: string[]): boolean =>
  text.split(" ... ").every((part) => quotes.some((quote) => norm(quote).includes(norm(part))));

const UNITS: Record<string, number> = {
  one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10, eleven: 11, twelve: 12,
  twenty: 20, thirty: 30, forty: 40, fifty: 50, sixty: 60, seventy: 70, eighty: 80, ninety: 90,
};
const numbersIn = (value: string): Set<number> => {
  const found = new Set<number>();
  for (const m of value.matchAll(/\d[\d,]*(?:\.\d+)?|\.\d+/g)) found.add(Number(m[0].replace(/,/g, "")));
  let run = 0;
  for (const word of value.toLowerCase().split(/[^a-z]+/)) {
    if (word === "hundred" && run > 0) run *= 100;
    else if (word in UNITS) run += UNITS[word]!;
    else {
      if (run > 0) found.add(run);
      run = 0;
    }
  }
  if (run > 0) found.add(run);
  return found;
};
const unsupportedNumbers = (summary: string, text: string): number[] => {
  const inText = numbersIn(text);
  return [...numbersIn(summary)].filter((n) => n !== 1 && !inText.has(n));
};

const ADVICE = /\b(you should|you need to|we recommend|recommended|best|ought to|suitable|right for you)\b/i;
const published = (f: Raw) => f.status !== "not-verified";

describe("divorce court facts: data", () => {
  it("has one row per jurisdiction, keyed by state code", () => {
    expect(Object.keys(DATA).sort()).toEqual(STATES.map((s) => s.code).sort());
  });

  it("every published fact has a summary, a verbatim text, cited official https sources and the day it was read", () => {
    let n = 0;
    for (const [code, row] of Object.entries(DATA)) {
      for (const kind of KINDS) {
        const f = row[kind];
        expect(["verified", "set-locally", "not-verified"]).toContain(f.status);
        if (!published(f)) {
          expect(Object.keys(f), `${code} ${kind}`).toEqual(["status"]);
          continue;
        }
        n++;
        expect(Object.keys(f).sort(), `${code} ${kind}`).toEqual(["checkedOn", "sources", "status", "summary", "text"]);
        expect(f.text!.length, `${code} ${kind}`).toBeGreaterThan(5);
        expect(f.summary!, `${code} ${kind}`).toMatch(/^[A-Z$\d]/);
        expect(f.summary!.length, `${code} ${kind}`).toBeLessThanOrEqual(100);
        expect(f.sources!.length, `${code} ${kind}`).toBeGreaterThan(0);
        for (const s of f.sources!) {
          expect(s.citation.length, `${code} ${kind}`).toBeGreaterThan(5);
          expect(isOfficialHost(s.url), `${code} ${kind} ${s.url}`).toBe(true);
        }
        expect(READ_DAYS, `${code} ${kind}`).toContain(f.checkedOn);
        if (kind === "residency") expect(f.status).toBe("verified");
      }
    }
    expect(n).toBeGreaterThan(70);
    expect(Object.values(DATA).some((r) => r.filingFee.status === "set-locally")).toBe(true);
  });

  it("positive controls: a non-official host or an http source is rejected", () => {
    expect(isOfficialHost("https://www.example.com/divorce")).toBe(false);
    expect(isOfficialHost("https://divorcehelp.org/fees")).toBe(false);
    expect(isOfficialHost("http://www.azleg.gov/ars/25/00312.htm")).toBe(false);
    expect(isOfficialHost("https://www.azleg.gov/ars/25/00312.htm")).toBe(true);
  });

  it("the new text carries no advice vocabulary", () => {
    for (const [code, row] of Object.entries(DATA)) {
      for (const kind of KINDS) {
        const f = row[kind];
        if (published(f)) {
          const all = `${f.summary} ${f.text} ${f.sources!.map((s) => s.citation).join(" ")}`;
          expect(all, `${code} ${kind}`).not.toMatch(ADVICE);
        }
      }
    }
    expect("you should file in the best county").toMatch(ADVICE);
  });
});

describe("divorce court facts: the summary states nothing the quote does not", () => {
  const facts = Object.entries(DATA).flatMap(([code, row]) =>
    KINDS.filter((k) => published(row[k])).map((k) => [code, k, row[k]] as const),
  );

  it.each(facts)("%s %s: every number in the summary is in the quoted text", (_code, _kind, f) => {
    expect(unsupportedNumbers(f.summary!, f.text!)).toEqual([]);
  });

  it("a set-locally fee summary carries no amount and a stated fee summary carries one", () => {
    for (const [code, kind, f] of facts) {
      if (kind !== "filingFee") continue;
      if (f.status === "set-locally") expect(f.summary, code).not.toMatch(/[$\d]/);
      else expect(f.summary, code).toMatch(/\$\d/);
    }
  });

  it("positive controls: a changed amount, a dropped word-number and a wrong period are caught", () => {
    expect(unsupportedNumbers("$170", "one hundred sixty dollars")).toEqual([170]);
    expect(unsupportedNumbers("$160", "one hundred sixty dollars ($160.00)")).toEqual([]);
    expect(unsupportedNumbers("One spouse: 60 days", "maintained for ninety days before filing")).toEqual([60]);
    expect(unsupportedNumbers("One spouse: 90 days", "maintained for ninety days before filing")).toEqual([]);
  });
});

describe("divorce court facts: a quote keeps the charges and alternatives its source attaches", () => {
  const has = (code: string, kind: (typeof KINDS)[number], ...needles: Array<string | RegExp>) => {
    const f = DATA[code]![kind];
    expect(published(f), `${code} ${kind}`).toBe(true);
    for (const n of needles) {
      if (typeof n === "string") expect(f.text, `${code} ${kind}`).toContain(n);
      else expect(f.text, `${code} ${kind}`).toMatch(n);
    }
  };

  it.each([
    ["DE", ["$10 Court Security Fee", "{Cost Per Matter} 90.00"]],
    ["FL", ["up to $295", "$4", "$5", "$55", "$37.50", "summons", "$10.50"]],
    ["HI", ["$ 265.00", "minor children"]],
    ["KS", ["not to exceed $22", "not be more than $4"]],
    ["MA", ["$15 surcharge", "summons is an additional $5"]],
    ["ME", ["$5 for the packet and summons"]],
    ["MI", ["$25", "$80", "$40"]],
    ["MN", ["law library fee", "filing fee of $50"]],
    ["OK", ["$183.00", "Seven Dollars ($7.00)"]],
    ["TN", ["$250", "litigation taxes"]],
    ["TX", ["$137", "$213"]],
    ["WA", ["$40", "$50", "$54"]],
    ["WV", ["$25 Parent Education Fee", "$30"]],
  ] as const)("%s filing fee names the added charges", (code, needles) => {
    has(code, "filingFee", ...needles);
  });

  it.each([
    ["AZ", [/stationed in this state/]],
    ["CA", ["Same-sex couples", "Domestic partners"]],
    ["CO", ["182 days"]],
    ["CT", ["returned to this state", "arose after either party moved"]],
    ["DE", ["stationed in this State", "same-gender marriages"]],
    ["IA", [/^Except where the respondent is a resident/]],
    ["IL", ["stationed in Illinois", "before the final judgement"]],
    ["KS", ["Military residence"]],
    ["KY", [/^one \(1\) of the parties/]],
    ["ME", ["The defendant is a resident of this State"]],
    ["MI", ["1 year immediately preceding", "10 days immediately preceding"]],
    ["MN", ["stationed in this state"]],
    ["MT", ["stationed in this state"]],
    ["NM", ["domicile"]],
    ["NY", ["two years", "both parties are residents thereof at the time"]],
    ["SC", ["only three months"]],
    ["WA", ["is married or in a domestic partnership to a party"]],
    ["WV", ["were married in West Virginia"]],
    ["WY", ["the marriage was solemnized in this state"]],
  ] as const)("%s residency names the alternatives", (code, needles) => {
    has(code, "residency", ...needles);
  });

  it.each([
    ["DE", "filingFee", ["$10 court security fee", "$90 for each added matter"]],
    ["FL", "filingFee", ["$4, $5, $55 and $37.50", "$10 for a summons", "$10.50 at final judgment"]],
    ["IN", "filingFee", ["$20 in some counties", "service of process is extra"]],
    ["KS", "filingFee", ["up to $22 through June 30, 2030", "up to $4 more in Johnson and Sedgwick counties"]],
    ["MI", "filingFee", ["required $25 e-filing fee", "$80 more if custody or parenting time", "$40 if only support"]],
    ["MN", "filingFee", ["$340 plus a $50 dissolution filing fee", "law library fee that is set locally"]],
    ["OK", "filingFee", ["$6, $25, $10, $2, $10 and $7", "other charges may apply"]],
    ["WA", "filingFee", ["$40, $50 and $54", "two county surcharges of up to $20 each"]],
    ["CA", "residency", ["3 months in the county", "separate rules for some couples"]],
    ["CO", "residency", ["children: 182 days"]],
    ["MA", "residency", ["Filing spouse: 1 year", "the couple lived there and the reason for divorce arose there"]],
    ["NE", "residency", ["married there under 1 year ago and living there ever since"]],
    ["NY", "residency", ["1 year with a listed tie", "both live in New York and the cause arose there"]],
    ["TN", "residency", ["Filing spouse resident when the acts occurred", "for acts out of state, 6 months for one spouse"]],
  ] as const)("%s %s: the short summary keeps the conditions and added charges", (code, kind, phrases) => {
    for (const phrase of phrases) expect(DATA[code]![kind].summary, `${code} ${kind}`).toContain(phrase);
  });

  it("a rule whose official text could not be read in full is not published", () => {
    for (const code of ["AK", "IN"]) expect(DATA[code]!.residency.status, code).toBe("not-verified");
    for (const code of ["GA", "IL", "LA"]) expect(DATA[code]!.filingFee.status, code).toBe("not-verified");
  });

  it("a state whose own court or code says the amount depends on the county shows no statewide amount", () => {
    for (const code of ["AZ", "NV", "VA"]) expect(DATA[code]!.filingFee.status, code).toBe("set-locally");
  });
});

describe("divorce court facts: repository record", () => {
  it("holds one record per source of every published fact, and the quotes support the published text", () => {
    const publishedFacts = Object.entries(DATA).flatMap(([code, row]) =>
      KINDS.filter((k) => published(row[k])).map((k) => [code, k, row[k]] as const),
    );
    expect(RECORD.length).toBe(publishedFacts.reduce((n, [, , f]) => n + f.sources!.length, 0));
    for (const [code, kind, f] of publishedFacts) {
      const recs = RECORD.filter((r) => r.state === code && r.fact === kind);
      expect(recs.map((r) => r.url).sort(), `${code} ${kind}`).toEqual(f.sources!.map((s) => s.url).sort());
      for (const r of recs) {
        expect(r.checkedOn, `${code} ${kind}`).toBe(f.checkedOn);
        expect(r.quote.length, `${code} ${kind} ${r.url}`).toBeGreaterThan(5);
      }
      expect(quoteSupports(f.text!, ...recs.map((r) => r.quote)), `${code} ${kind}`).toBe(true);
    }
  });

  it("positive control: a changed amount or an invented sentence is not supported by the quote", () => {
    const r = RECORD.find((x) => x.state === "CO" && x.fact === "filingFee")!;
    expect(quoteSupports(DATA.CO!.filingFee.text!, r.quote)).toBe(true);
    expect(quoteSupports(DATA.CO!.filingFee.text!.replace("$260", "$270"), r.quote)).toBe(false);
    expect(quoteSupports("There is no county requirement.", r.quote)).toBe(false);
  });
});

describe("divorce court facts: cell", () => {
  it("a Not verified cell shows no digit and no dollar sign", () => {
    const html = renderToStaticMarkup(createElement(DivorceFactCell, { fact: { status: "not-verified" } }));
    expect(plain(html)).toBe("Not verified");
    expect(plain(html)).not.toMatch(/[\d$]/);
  });

  it("a published cell shows the summary, the quoted text, every source link and the check date", () => {
    for (const f of [DATA.CO!.filingFee, DATA.FL!.filingFee] as Array<Required<Raw> & { status: "verified" }>) {
      const html = renderToStaticMarkup(createElement(DivorceFactCell, { fact: f }));
      expect(html.indexOf(esc(f.summary))).toBeGreaterThan(-1);
      expect(html.indexOf(esc(f.summary))).toBeLessThan(html.indexOf(`“${esc(f.text)}”`));
      for (const s of f.sources) expect(html).toContain(`href="${esc(s.url)}"`);
      expect(html).toContain(`Checked ${formatDate(f.checkedOn, "day")}`);
    }
  });

  it("a long quote opens from a keyboard-reachable control, a short one is printed as it is", () => {
    const long = renderToStaticMarkup(createElement(DivorceFactCell, { fact: DATA.VA!.residency as never }));
    expect(long).toMatch(/<details[^>]*><summary[^>]*>Read the quoted text<svg[^>]*aria-hidden="true"[^>]*>.*?<\/svg><\/summary>/);
    expect(long.match(/<summary[^>]*class="([^"]*)"/)?.[1]).toContain("min-h-11");
    expect(renderToStaticMarkup(createElement(DivorceFactCell, { fact: DATA.CO!.filingFee as never }))).not.toContain("<details");
  });
});

describe("/divorce-cost-by-state: table cells equal the data", () => {
  it("every state row shows its published text, link and date, and unverified cells only say Not verified", async () => {
    const html = await renderPage(DivorceCostByStatePage);
    const rows = html.split("<tr").slice(2);
    expect(rows).toHaveLength(STATES.length);
    for (const state of STATES) {
      const row = rows.find((r) => r.includes(`>${esc(state.name)}<`))!;
      expect(row, state.name).toBeDefined();
      const cells = row.split("<td").slice(1);
      expect(cells).toHaveLength(5);
      const neither = KINDS.every((kind) => !published(DATA[state.code]![kind]));
      KINDS.forEach((kind, i) => {
        const cell = cells[3 + i]!;
        const f = DATA[state.code]![kind];
        const label = kind === "residency" ? "Residency requirement:" : neither ? "Court filing fee and residency requirement:" : "Court filing fee:";
        const body = plain(cell.replace(/^[^>]*>/, "")).replace(label, "").trim();
        if (!published(f)) {
          expect(body, `${state.code} ${kind}`).toBe("Not verified");
          expect(body).not.toMatch(/[\d$]/);
        } else {
          expect(cell).toContain(esc(f.summary!));
          expect(cell).toContain(esc(f.text!));
          for (const s of f.sources!) {
            expect(cell).toContain(`href="${esc(s.url)}"`);
            expect(cell).toContain(esc(s.citation));
          }
          expect(cell).toContain(`Checked ${formatDate(f.checkedOn!, "day")}`);
        }
      });
    }
  });

  it("stacks under md so the table needs no horizontal page scroll at 320px", async () => {
    const html = await renderPage(DivorceCostByStatePage);
    expect(html).toContain('<table role="table" class="block w-full text-sm md:table md:min-w-full">');
    const alwaysScrolls = /<div class="(?:[^"]*\s)?overflow-x-auto/;
    expect(html).not.toMatch(alwaysScrolls);
    for (const list of ["overflow-x-auto", "mt-4 overflow-x-auto", "overflow-x-auto rounded-lg"]) expect(`<div class="${list}">`).toMatch(alwaysScrolls);
    expect('<div class="md:overflow-x-auto">').not.toMatch(alwaysScrolls);
    expect(html).toContain("md:overflow-x-auto");
    expect(html).toMatch(/<tr[^>]*class="grid grid-cols-\[minmax\(0,1fr\)_[^"]*md:table-row/);
    expect(html).toMatch(/<td role="cell" class="md:table-cell [^"]*col-span-3/);
  });

  it("the prose counts equal the data", async () => {
    const html = plain(await renderPage(DivorceCostByStatePage));
    const all = Object.values(DATA);
    const fee = all.filter((r) => published(r.filingFee)).length;
    const stated = all.filter((r) => r.filingFee.status === "verified").length;
    const local = all.filter((r) => r.filingFee.status === "set-locally").length;
    const res = all.filter((r) => published(r.residency)).length;
    expect(divorceFactCounts()).toEqual({ filingFee: fee, filingFeeStated: stated, filingFeeSetLocally: local, residency: res });
    expect(html).toContain(
      `${fee} of ${STATES.length} jurisdictions have a filing fee entry (${stated} with an amount in the source and ${local} set locally) and ${res} of ${STATES.length} have a residency requirement entry.`,
    );
    expect(fee).toBe(stated + local);
    expect(html).not.toContain(`${fee + 1} of ${STATES.length} jurisdictions have a filing fee`);
  });

  it("intro, method paragraph and FAQ describe both kinds of figure and the new text has no advice vocabulary", async () => {
    const html = plain(await renderPage(DivorceCostByStatePage)).replace(/&#x27;/g, "'");
    expect(html.indexOf("Figures shown are median estimated total costs")).toBeLessThan(html.indexOf("How these estimates are built"));
    expect(html).toContain("cost estimates above are modeled from published national fee guides");
    expect(html).toContain("The court filing fee and residency requirement columns are not estimates");
    expect(html).toMatch(/The cost estimates are medians modeled from national guides and rate surveys.*quoted from each state.s court, government or legislature page/);
    expect(html).toContain("a state marked Not verified has no figure in those columns");
    const prose = html.replace(/“[^”]*”/g, " ");
    expect(prose).not.toMatch(ADVICE);
  });
});

describe("the scope of a filing fee entry is stated next to it", () => {
  const SCOPE = "A filing fee entry covers the charges stated in the source linked with it";
  it("on the comparison page and on a state page that has one", async () => {
    expect(plain(await renderPage(DivorceCostByStatePage))).toContain(SCOPE);
    for (const state of STATES) {
      const html = plain(await renderPage(StateHubPage, { state: state.slug } as never));
      expect(html.includes(SCOPE), state.slug).toBe(published(DATA[state.code]!.filingFee));
    }
  });

  it("the page description counts only states with an amount", async () => {
    const stated = Object.values(DATA).filter((r) => r.filingFee.status === "verified").length;
    const description = String((await divorceMetadata()).description);
    expect(description).toContain(`filing fee amounts for ${stated} `);
    expect(description.length).toBeLessThanOrEqual(160);
  });
});

describe("state overview pages", () => {
  it.each(STATES.map((s) => [s.name, s.slug, s.code] as const))("%s shows its row only when a fact is published", async (_n, slug, code) => {
    const raw = await renderPage(StateHubPage, { state: slug } as never);
    const row = DATA[code]!;
    const any = published(row.filingFee) || published(row.residency);
    const marker = 'id="divorce-court-facts"';
    expect(raw.includes(marker)).toBe(any);
    if (!any) {
      expect(raw).not.toContain("Residency requirement");
      return;
    }
    const start = raw.indexOf(marker);
    const section = raw.slice(start, raw.indexOf("</section>", start));
    const dds = section.split("<dd>").slice(1).map((d) => d.slice(0, d.indexOf("</dd>")));
    expect(dds).toHaveLength(2);
    KINDS.forEach((kind, i) => {
      const f = row[kind];
      if (!published(f)) {
        expect(plain(dds[i]!)).toBe("Not verified");
        expect(plain(dds[i]!)).not.toMatch(/[\d$]/);
      } else {
        expect(dds[i]).toContain(esc(f.summary!));
        expect(dds[i]).toContain(esc(f.text!));
        for (const s of f.sources!) expect(dds[i]).toContain(`href="${esc(s.url)}"`);
        expect(dds[i]).toContain(`Checked ${formatDate(f.checkedOn!, "day")}`);
      }
    });
  });

  it("positive control: the data has states with no fact at all and states with both", () => {
    const none = Object.values(DATA).filter((r) => !published(r.filingFee) && !published(r.residency));
    const both = Object.values(DATA).filter((r) => published(r.filingFee) && published(r.residency));
    expect(none.length).toBeGreaterThan(0);
    expect(both.length).toBeGreaterThan(0);
  });
});

describe("state divorce cost pages: the filing fee line comes from the same data", () => {
  it.each(STATES.map((s) => [s.name, s.slug, s.code] as const))("%s", async (_n, slug, code) => {
    const raw = await renderPage(StateCategoryPage, { state: slug, slug: "divorce-cost" } as never);
    const html = plain(raw).replace(/&#x27;/g, "'").replace(/&amp;/g, "&");
    const f = DATA[code]!.filingFee;
    const fee = findVerifiedFee(code, "divorce");
    if (!published(f)) {
      expect(fee).toBeNull();
      expect(html).toContain("Court filing fee depends on the state, court and case type");
      expect(html).not.toMatch(/[Cc]ourt filing fee \(?\$/);
      return;
    }
    const line = verifiedFeeLine(fee!);
    expect(line.toLowerCase()).toContain(f.summary!.toLowerCase());
    // The schedule prints the line as its name and what stood in parentheses.
    const { name, amount, detail } = feeRow(line);
    expect(html).toContain(`${name} ${amount ?? detail}`);
    expect(html).toContain(`Checked ${formatDate(f.checkedOn!, "day")}`);
    for (const s of f.sources!) expect(raw).toContain(`href="${esc(s.url)}"`);
    expect(html).not.toContain("varies by county");
  });

  it("a share of the median is printed only for a single amount or a plain range", async () => {
    const share = /Court filing fee (?:is|runs) \$[\d,]+(?:–\$[\d,]+)?, or [\d.]+%(?:–[\d.]+%)? of the ([A-Za-z. ]+) median/;
    const page = async (slug: string) => plain(await renderPage(StateCategoryPage, { state: slug, slug: "divorce-cost" } as never));
    expect(await page("colorado")).toMatch(/Court filing fee is \$260, or \d+(\.\d)?% of the Colorado median\./);
    for (const slug of ["california", "florida", "west-virginia", "tennessee", "oklahoma", "nevada", "alabama", "texas", "minnesota", "delaware"]) {
      expect(await page(slug), slug).not.toMatch(share);
    }
  });

  it("a single-amount fee prints once, with its source and date, and no zero-width range", async () => {
    const raw = await renderPage(StateCategoryPage, { state: "colorado", slug: "divorce-cost" } as never);
    const text = plain(raw);
    expect(text).toContain("Court filing fee $260");
    expect(text).not.toMatch(/\$260\s*[–-]\s*\$260/);
    expect(raw).toContain('href="https://www.coloradojudicial.gov/self-help/list-fees"');
  });
});

describe("dates", () => {
  it("the page family date is the day its last change was released", () => {
    const rec = getFamilyDate("page:divorce-cost-by-state")!;
    expect(rec.date).toBe(PAGE_DATE);
    expect(rec.basis).toBe("content-changed");
    expect(dateEvidence["page:divorce-cost-by-state"]).toContain("Not verified");
  });
});
