import { describe, expect, it } from "vitest";
import type { Metadata } from "next";
import { renderPage } from "./helpers/render";
import EmbedIndexPage from "@/app/embed/page";
import EmbedPage from "@/app/embed/[state]/[slug]/page";
import CategoryHubPage, { generateMetadata as categoryMetadata } from "@/app/category/[category]/page";
import ComparePage from "@/app/compare/page";
import DivorceByStatePage from "@/app/divorce-cost-by-state/page";
import IncomeLimitsPage from "@/app/chapter-7-income-limits/page";
import SmallEstatePage from "@/app/small-estate-affidavit/page";
import GuidePage from "@/app/how-legal-fees-work/page";
import HomePage from "@/app/page";
import SettlementPage from "@/app/settlement-estimator/page";
import StateCategoryPage, { generateMetadata as pageMetadata } from "@/app/[state]/[slug]/page";
import StateHubPage, { generateMetadata as stateMetadata } from "@/app/[state]/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";
import UpdatesPage from "@/app/updates/page";
import divorceFacts from "@/data/divorce-court-facts.json";
import smallEstates from "@/data/small-estate.json";
import facts from "@/data/state-facts.json";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { incomeLine } from "@/lib/constants/chapter7-income";
import { formatCurrency } from "@/lib/utils/format";
import { findAllFacts } from "@/lib/repositories/official-facts-repository";

interface Partial {
  name: RegExp;
  covers: RegExp;
}

const PARTIAL: Record<string, Partial> = {
  "personal-injury": { name: /personal injury/i, covers: /case[- ]expenses?/i },
  "real-estate": { name: /real estate/i, covers: /attorney[- ]fees?|lawyer(?:'s)? time|lawyer: \d+ hours?/i },
};

const HOURLY = /\$[\d,]+(?:\s*(?:–|to|and)\s*\$[\d,]+)?\s*(?:\/ ?h(?:ou)?r|an hour|per hour)/g;
/** A court's or agency's own amount stands with its source; the rule is for figures the site works out. */
const AMOUNT = /\$\d[\d,]*(?:\.\d+)?/g;
const amountsIn = (value: unknown) => [...JSON.stringify(value).matchAll(AMOUNT)].map((m) => m[0].replace(/,$/, ""));
const officialIn = (code: string) =>
  new Set([
    ...amountsIn(facts.filter((fact) => fact.state === code || fact.state === "US")),
    ...amountsIn((divorceFacts as Record<string, unknown>)[code] ?? null),
  ]);
const NONE: ReadonlySet<string> = new Set();
const hasFigure = (text: string, official: ReadonlySet<string> = NONE) =>
  (text.replace(HOURLY, "").match(AMOUNT) ?? []).some((amount) => !official.has(amount.replace(/,$/, "")));

const plain = (html: string) =>
  html
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ")
    .trim();

const visibleHtml = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, "").replace(/<svg[\s\S]*?<\/svg>/g, "");

const strings = (value: unknown): string[] =>
  typeof value === "string" ? [value] : value && typeof value === "object" ? Object.values(value).flatMap(strings) : [];

const hiddenTexts = (html: string, meta?: Metadata) => [
  ...[...html.matchAll(/<img\b[^>]*\balt="([^"]*)"/g)].map((m) => plain(m[1]!)),
  ...[...html.matchAll(/<script type="application\/ld\+json">([\s\S]*?)<\/script>/g)].flatMap((m) =>
    strings(JSON.parse(m[1]!.replace(/\\u003c/g, "<"))),
  ),
  ...(meta ? strings([meta.title, meta.description, meta.openGraph, meta.twitter]) : []),
];

const blocks = (html: string) =>
  [...visibleHtml(html).matchAll(/<(p|li|dd|dt|figcaption|caption|h[1-6]|tr|a|label)\b[^>]*>([\s\S]*?)<\/\1>/g)].map((m) => ({
    tag: m[1]!,
    text: plain(m[2]!),
  }));

const sections = (html: string) =>
  visibleHtml(html)
    .split(/(?=<h[1-4]\b)/)
    .map((part) => ({ heading: plain(/^<h[1-4][^>]*>([\s\S]*?)<\/h[1-4]>/.exec(part)?.[1] ?? ""), text: plain(part) }));

/** Sections whose dollar amounts are not this page's estimates: hourly rates, and nationwide ranges for single tasks. */
const OTHER_FIGURES = /charge per hour|^Common .+ Fees\b/;

// A court's own "total" ("the total fault") is a quotation, not the site naming a figure.
const QUOTED = [...facts.flatMap((fact) => [fact.summary, ...fact.exceptions]), JSON.stringify(divorceFacts)].join("\n").replace(/[ \t]+/g, " ");
const quoted = (sentence: string) => QUOTED.includes(sentence.replace(/^(?:When it is different |[^:]{1,60}: )/, ""));
// A row prints a fact's exceptions one after another without stops, so whole quotations are taken out before the sentences are cut.
const QUOTATIONS = findAllFacts()
  .flatMap((fact) => [fact.summary, ...fact.exceptions])
  .filter((words) => /\btotals?\b/i.test(words))
  .map((words) => words.replace(/\s+/g, " ").trim());
const unquoted = (text: string) => QUOTATIONS.reduce((left, words) => left.split(words).join(" "), text);
const callsItATotal = (sentence: string, covers: RegExp, official: ReadonlySet<string>) =>
  // The calculator's two lines that say what the total holds are the basis itself.
  /\btotals?\b/i.test(sentence.replace(/total closing costs|not in the total|what the total is made of|total amount before anything is taken out/gi, "")) ||
  (/total closing costs/i.test(sentence) && hasFigure(sentence, official) && !covers.test(sentence));

function ownPageProblems(html: string, meta: Metadata, { covers }: Partial, official = NONE): string[] {
  const out: string[] = [];
  for (const text of hiddenTexts(html, meta)) if (hasFigure(text, official) && !covers.test(text)) out.push(`hidden text: ${text}`);
  for (const { heading, text } of sections(html)) {
    if (hasFigure(text, official) && !OTHER_FIGURES.test(heading) && !covers.test(text)) out.push(`section [${heading}]: ${text}`);
  }
  for (const { tag, text } of blocks(html)) {
    if (tag === "a" && hasFigure(text, official) && !covers.test(text)) out.push(`link: ${text}`);
    for (const sentence of unquoted(text).split(/(?<=[.?!])\s+/)) {
      // A box's label asks for the visitor's own total; the site calls nothing a total there.
      if (tag !== "label" && !quoted(sentence) && callsItATotal(sentence, covers, official)) out.push(`called a total: ${sentence}`);
    }
  }
  return out;
}

function otherPageProblems(html: string, meta?: Metadata, own?: string, official = NONE): string[] {
  const texts = [...hiddenTexts(html, meta), ...blocks(html).map((b) => b.text)];
  return Object.entries(PARTIAL)
    .filter(([slug]) => slug !== own)
    .flatMap(([slug, { name, covers }]) =>
      texts
        .filter((t) => name.test(t.replace(/other than personal injury/gi, "")) && hasFigure(t, official) && !covers.test(t))
        .map((t) => `${slug} figure without its basis: ${t}`),
    );
}

const params = <T,>(value: T) => ({ params: Promise.resolve(value) });
const report = (path: string, problems: string[]) => problems.map((p) => `${path} ${p}`.slice(0, 400));

describe("a personal injury or closing figure says what it covers wherever it appears", () => {
  it.each(Object.keys(PARTIAL))("on its own state pages: %s", async (category) => {
    const problems: string[] = [];
    for (const { slug: state, code } of STATES) {
      const slug = `${category}-cost`;
      const html = await renderPage(StateCategoryPage, { state, slug });
      const meta = await pageMetadata(params({ state, slug }));
      const official = officialIn(code);
      problems.push(...report(`/${state}/${slug}`, [...ownPageProblems(html, meta, PARTIAL[category]!, official), ...otherPageProblems(html, meta, category, official)]));
    }
    expect(problems).toEqual([]);
  });

  it.each(CATEGORIES.map((c) => c.slug).filter((slug) => !PARTIAL[slug]))("on the state pages of other matters: %s", async (category) => {
    const problems: string[] = [];
    for (const { slug: state, code } of STATES) {
      const slug = `${category}-cost`;
      const html = await renderPage(StateCategoryPage, { state, slug });
      const meta = await pageMetadata(params({ state, slug }));
      problems.push(...report(`/${state}/${slug}`, otherPageProblems(html, meta, undefined, officialIn(code))));
    }
    expect(problems).toEqual([]);
  });

  it("on the state hubs", async () => {
    const problems: string[] = [];
    for (const { slug: state, code } of STATES) {
      const html = await renderPage(StateHubPage, { state });
      problems.push(...report(`/${state}`, otherPageProblems(html, await stateMetadata(params({ state })), undefined, officialIn(code))));
    }
    expect(problems).toEqual([]);
  });

  it("on the category hubs", async () => {
    const problems: string[] = [];
    const official = new Set(STATES.flatMap((s) => [...officialIn(s.code)]));
    for (const { slug: category } of CATEGORIES) {
      const html = await renderPage(CategoryHubPage, { category });
      const meta = await categoryMetadata(params({ category }));
      const own = PARTIAL[category] ? ownPageProblems(html, meta, PARTIAL[category], official) : [];
      problems.push(...report(`/category/${category}`, [...own, ...otherPageProblems(html, meta, category, official)]));
    }
    expect(problems).toEqual([]);
  });

  it("on the home page, the tools, the guide, the statistics and the update log", async () => {
    const pages = {
      "/": HomePage,
      "/compare": ComparePage,
      "/divorce-cost-by-state": DivorceByStatePage,
      "/chapter-7-income-limits": IncomeLimitsPage,
      "/small-estate-affidavit": SmallEstatePage,
      "/embed": EmbedIndexPage,
      "/how-legal-fees-work": GuidePage,
      "/legal-cost-statistics": StatisticsPage,
      "/settlement-estimator": SettlementPage,
      "/updates": UpdatesPage,
    };
    const problems: string[] = [];
    // The statistics and divorce tables hold official figures of every state and nothing worked out.
    const every = new Set([...amountsIn(facts), ...amountsIn(divorceFacts)]);
    const lines = new Set([10_275, 17_149, 17_150, ...STATES.flatMap((s) => [1, 2, 3, 4].map((n) => incomeLine(s.code, n)))].map((n) => formatCurrency(n)));
    const own: Record<string, ReadonlySet<string>> = {
      "/chapter-7-income-limits": lines,
      "/small-estate-affidavit": new Set(amountsIn(smallEstates)),
      "/legal-cost-statistics": every,
      "/divorce-cost-by-state": every,
    };
    for (const [path, Page] of Object.entries(pages)) {
      problems.push(...report(path, otherPageProblems(await renderPage(Page), undefined, undefined, own[path] ?? NONE)));
    }
    expect(problems).toEqual([]);
  });

  it("in the embedded calculators", async () => {
    const problems: string[] = [];
    for (const category of Object.keys(PARTIAL)) {
      for (const { slug: state, code } of STATES) {
        const slug = `${category}-cost`;
        const html = await renderPage(EmbedPage, { state, slug });
        problems.push(...report(`/embed/${state}/${slug}`, otherPageProblems(html, undefined, undefined, officialIn(code))));
      }
    }
    expect(problems).toEqual([]);
  });

  it("positive control: an unlabeled figure, a figure called a total and an unlabeled link are all caught", () => {
    const html = `<h2>Tiers</h2><p>The $2,050 median is 27th.</p><p>Rate and total differ.</p><a href="/x">Texas $2,100</a>`;
    expect(ownPageProblems(html, {}, PARTIAL["real-estate"]!)).toHaveLength(3);
    expect(ownPageProblems("<p>Total closing costs are $2,050.</p>", {}, PARTIAL["real-estate"]!)).toHaveLength(2);
    expect(ownPageProblems("<p>Attorney fees are one line within total closing costs.</p>", {}, PARTIAL["real-estate"]!)).toEqual([]);
    expect(otherPageProblems("<p>A personal injury case runs $5,000.</p>")).toHaveLength(1);
    expect(otherPageProblems("<p>A personal injury case runs $5,000 in case expenses.</p>")).toEqual([]);
    expect(otherPageProblems("<p>Real estate lawyers bill $250 an hour.</p>")).toEqual([]);
  });
});
