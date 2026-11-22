import { describe, expect, it } from "vitest";
import { readFileSync } from "node:fs";
import { join } from "node:path";
import { renderToStaticMarkup } from "react-dom/server";
import { createElement } from "react";
import { renderPage } from "./helpers/render";
import DivorceCostByStatePage from "@/app/divorce-cost-by-state/page";
import StateHubPage from "@/app/[state]/page";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import { DivorceFactCell } from "@/components/seo/divorce-fact-cell";
import { STATES } from "@/lib/constants/states";
import facts from "@/data/divorce-court-facts.json";
import verifiedFees from "@/data/verified-fees.json";
import { getFamilyDate, formatDate } from "@/lib/content-dates";
import { divorceFactCounts } from "@/lib/services/divorce-court-facts-service";

type Raw = { status: string; text?: string; citation?: string; sourceUrl?: string; checkedOn?: string };
const DATA = facts as unknown as Record<string, { filingFee: Raw; residency: Raw }>;
const KINDS = ["filingFee", "residency"] as const;
const CHECKED = "2026-11-22";
const RECORD = JSON.parse(
  readFileSync(join(process.cwd(), "docs/verification/divorce-court-facts-2026-11-22.json"), "utf8"),
) as Array<{ state: string; fact: string; url: string; quote: string; checkedOn: string }>;

const norm = (s: string) => s.replace(/\s+/g, " ").trim();
const esc = (s: string) =>
  s.replace(/&/g, "&amp;").replace(/</g, "&lt;").replace(/>/g, "&gt;").replace(/"/g, "&quot;").replace(/'/g, "&#x27;");
const plain = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ").trim();

const OFFICIAL_EXTRA = new Set(["www.ksrevisor.org", "www.mainelegislature.org"]);
const isOfficialHost = (url: string): boolean => {
  const u = new URL(url);
  return u.protocol === "https:" && (/\.(gov|us)$/.test(u.hostname) || OFFICIAL_EXTRA.has(u.hostname));
};
const quoteSupports = (text: string, quote: string): boolean =>
  text.split(" ... ").every((part) => norm(quote).includes(norm(part)));

const ADVICE = /\b(you should|you need to|we recommend|recommended|best|ought to|suitable|right for you)\b/i;
const published = (f: Raw) => f.status !== "not-verified";

describe("divorce court facts: data", () => {
  it("has one row per jurisdiction, keyed by state code", () => {
    expect(Object.keys(DATA).sort()).toEqual(STATES.map((s) => s.code).sort());
  });

  it("every published fact has a verbatim text, a citation, an official https source and the check date", () => {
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
        expect(f.text!.length, `${code} ${kind}`).toBeGreaterThan(5);
        expect(f.citation!.length, `${code} ${kind}`).toBeGreaterThan(5);
        expect(isOfficialHost(f.sourceUrl!), `${code} ${kind} ${f.sourceUrl}`).toBe(true);
        expect(f.checkedOn).toBe(CHECKED);
        if (kind === "residency") expect(f.status).toBe("verified");
      }
    }
    expect(n).toBeGreaterThan(40);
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
        if (published(f)) expect(`${f.text} ${f.citation}`, `${code} ${kind}`).not.toMatch(ADVICE);
      }
    }
    expect("you should file in the best county").toMatch(ADVICE);
  });
});

describe("divorce court facts: repository record", () => {
  it("holds one record per published fact, with the quote that supports the published text", () => {
    const publishedFacts = Object.entries(DATA).flatMap(([code, row]) =>
      KINDS.filter((k) => published(row[k])).map((k) => [code, k, row[k]] as const),
    );
    expect(RECORD.length).toBe(publishedFacts.length);
    for (const [code, kind, f] of publishedFacts) {
      const recs = RECORD.filter((r) => r.state === code && r.fact === kind);
      expect(recs, `${code} ${kind}`).toHaveLength(1);
      const r = recs[0]!;
      expect(r.url).toBe(f.sourceUrl);
      expect(r.checkedOn).toBe(CHECKED);
      expect(quoteSupports(f.text!, r.quote), `${code} ${kind}`).toBe(true);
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

  it("a published cell shows the text, the source link and the check date", () => {
    const f = DATA.CO!.filingFee as Required<Raw> & { status: "verified" };
    const html = renderToStaticMarkup(createElement(DivorceFactCell, { fact: f }));
    expect(html).toContain(esc(f.text));
    expect(html).toContain(`href="${f.sourceUrl}"`);
    expect(html).toContain(`Checked ${formatDate(CHECKED, "day")}`);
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
      expect(cells).toHaveLength(6);
      KINDS.forEach((kind, i) => {
        const cell = cells[3 + i]!;
        const f = DATA[state.code]![kind];
        const label = kind === "filingFee" ? "Court filing fee" : "Residency requirement";
        const body = plain(cell.replace(/^[^>]*>/, "")).replace(label, "").trim();
        if (!published(f)) {
          expect(body, `${state.code} ${kind}`).toBe("Not verified");
          expect(body).not.toMatch(/[\d$]/);
        } else {
          expect(cell).toContain(esc(f.text!));
          expect(cell).toContain(`href="${esc(f.sourceUrl!)}"`);
          expect(cell).toContain(`Checked ${formatDate(f.checkedOn!, "day")}`);
          expect(cell).toContain(esc(f.citation!));
        }
      });
    }
  });

  it("stacks under md so the table needs no horizontal page scroll at 320px", async () => {
    const html = await renderPage(DivorceCostByStatePage);
    expect(html).toContain('<table class="block w-full text-sm md:table md:min-w-full">');
    expect(html).not.toMatch(/<div class="[^"]*(^|\s)overflow-x-auto/);
    expect(html).toContain("md:overflow-x-auto");
    expect(html).toMatch(/<tr[^>]*class="block [^"]*md:table-row/);
    expect(html).toMatch(/<td class="block [^"]*md:table-cell/);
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
    expect(html).toContain("cost estimates below are modeled from published national fee guides");
    expect(html).toContain("The court filing fee and residency requirement columns are not estimates");
    expect(html).toMatch(/The cost estimates are modeled from national guides and rate surveys.*quoted from each state.s court, government or legislature page/);
    expect(html).toContain("a state marked Not verified has no figure in those columns");
    const prose = html.replace(/“[^”]*”/g, " ");
    expect(prose).not.toMatch(ADVICE);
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
        expect(dds[i]).toContain(esc(f.text!));
        expect(dds[i]).toContain(`href="${esc(f.sourceUrl!)}"`);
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

describe("state divorce cost pages: verified fee line", () => {
  const entries = verifiedFees.filter((e) => e.category === "divorce");

  it("each entry matches a verified filing fee statement of that state with the same source and amount", () => {
    expect(entries.length).toBeGreaterThan(5);
    for (const e of entries) {
      if (e.state === "CA") continue;
      const f = DATA[e.state]!.filingFee;
      expect(f.status, e.state).toBe("verified");
      expect(f.sourceUrl).toBe(e.sourceUrl);
      expect(f.text, e.state).toContain(e.range.replace("$", ""));
      expect(e.fetchedOn).toBe(CHECKED);
    }
  });

  it("states with conditions, add-ons or a general civil fee stay out of the short line", () => {
    const out = ["AZ", "DE", "CT", "FL", "GA", "HI", "KS", "MA", "MI", "MT", "WY", "IL", "LA", "NV"];
    for (const s of out) expect(entries.find((e) => e.state === s), s).toBeUndefined();
  });

  it("a single-amount fee prints once, with its source and date, and no zero-width range", async () => {
    const raw = await renderPage(StateCategoryPage, { state: "colorado", slug: "divorce-cost" } as never);
    const text = plain(raw);
    expect(text).toContain("Court filing fee ($260)");
    expect(text).toMatch(/Court filing fee is \$260, or \d+(\.\d)?% of the Colorado median\./);
    expect(text).not.toMatch(/\$260\s*[–-]\s*\$260/);
    expect(text).toContain(`Checked ${formatDate(CHECKED, "day")}`);
    expect(raw).toContain('href="https://www.coloradojudicial.gov/self-help/list-fees"');
  });
});

describe("dates", () => {
  it("the page family date is the day the facts were read", () => {
    const rec = getFamilyDate("page:divorce-cost-by-state")!;
    expect(rec.date).toBe(CHECKED);
    expect(rec.basis).toBe("content-changed");
    expect(rec.evidence).toContain("Not verified");
  });
});
