import { describe, expect, it } from "vitest";
import costsSeed from "@/data/seed/costs.json";
import { renderPage } from "./helpers/render";
import { PAGES, collect, money, pageKey, seedTable, strictRank, usd } from "./helpers/k4a-oracle";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import StateHubPage, { generateMetadata as stateMetadata } from "@/app/[state]/page";
import CategoryHubPage from "@/app/category/[category]/page";
import ComparePage from "@/app/compare/page";
import DivorceByStatePage from "@/app/divorce-cost-by-state/page";
import StatisticsPage from "@/app/legal-cost-statistics/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { datasetSentences, stateShapeSentences } from "@/lib/seo/state-context";
import { joinList, lowerKeepAcronyms } from "@/lib/utils/format";

interface SeedRow {
  category: string;
  complexity: string;
  common_fees: string[];
}

const SEED = costsSeed as unknown as SeedRow[];
const TAG: Record<string, string> = { "personal-injury": " (case expenses)", "real-estate": " (attorney fees)" };

const main = (html: string) => {
  const start = html.indexOf("<main");
  return (start < 0 ? html : html.slice(start, html.indexOf("</main>")))
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<!--[\s\S]*?-->/g, "")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/&quot;/g, '"')
    .replace(/\s+/g, " ");
};

describe("a state description names the matters its two amounts belong to", () => {
  it.each(STATES.map((s) => [s.name, s.slug, s.code] as const))("%s", async (_name, slug, code) => {
    const meta = await stateMetadata({ params: Promise.resolve({ state: slug }) } as never);
    const medians = CATEGORIES.map((c) => ({ c, median: seedTable(c.slug, "moderate").find((r) => r.code === code)!.median }));
    const at = (value: number) =>
      joinList(medians.filter((m) => m.median === value).map(({ c }) => `${lowerKeepAcronyms(c.displayName)}${TAG[c.slug] ?? ""}`));
    const low = Math.min(...medians.map((m) => m.median));
    const high = Math.max(...medians.map((m) => m.median));
    const description = String(meta.description);
    expect(description).toContain(`from ${usd(low)} for ${at(low)} to ${usd(high)} for ${at(high)}`);
    expect(description.length).toBeLessThanOrEqual(160);
    expect(description.length).toBeGreaterThanOrEqual(70);
  });
});

describe("a page that says its figures are shown as ranges shows a range", () => {
  const RANGE = /\$[\d,]+ ?[–-] ?\$[\d,]+|[Rr]ange \$[\d,]+ to \$[\d,]+/;
  it.each([
    ["/compare", () => renderPage(ComparePage as never)],
    ["/legal-cost-statistics", () => renderPage(StatisticsPage as never)],
    ["/divorce-cost-by-state", () => renderPage(DivorceByStatePage as never)],
    ["/ohio", () => renderPage(StateHubPage as never, { state: "ohio" } as never)],
    ["/category/divorce", () => renderPage(CategoryHubPage as never, { category: "divorce" } as never)],
    ["/ohio/divorce-cost", () => renderPage(StateCategoryPage as never, { state: "ohio", slug: "divorce-cost" } as never)],
  ] as const)("%s", async (_path, render) => {
    const text = main(await render());
    if (/shown as ranges|modeled range and hourly rate/.test(text)) expect(text).toMatch(RANGE);
    expect(text).toMatch(/not quotes from firms in|not a count of each state's local court fees/);
  });
});

describe("an FAQ question is answered by the text under it", () => {
  const templates = CATEGORIES.flatMap((c) => (c.faqTemplates ?? []).map((t) => ({ slug: c.slug, q: t.questionTemplate, a: t.answerTemplate })));

  it("a question that asks how much, or what the total or the difference in costs is, gets amounts", () => {
    const v = templates.flatMap(({ slug, q, a }) => {
      const wanted = /^How much|^What does .+ cost\b|\btotal costs\b/.test(q) ? 1 : /difference between .+ costs\b/.test(q) ? 2 : 0;
      return (a.match(/\$[\d,]+/g) ?? []).length < wanted ? [`${slug}: ${q}`] : [];
    });
    expect(v).toEqual([]);
  });

  it("a question that asks what a deadline is gets one, and a yes-or-no question starts with yes or no", () => {
    const v = templates.flatMap(({ slug, q, a }) => {
      const asksTerm = /^What is the (?:statute of limitations|deadline)/.test(q);
      const yesNo = /^(?:Is|Are|Do|Does|Can) /.test(q) && !/ or /.test(q);
      return (asksTerm && !/\d+ years?/.test(a)) || (yesNo && !/^(?:Yes|No)\b/.test(a)) ? [`${slug}: ${q}`] : [];
    });
    expect(v).toEqual([]);
  });

  it("the two bankruptcy filing fees in the answer are the ones in the fee list", () => {
    const listed = (chapter: 7 | 13) => [
      ...new Set(
        SEED.filter((r) => r.category === "bankruptcy").flatMap((r) =>
          r.common_fees.flatMap((fee) => fee.match(new RegExp(`^Chapter ${chapter} filing fee \\((\\$\\d+)\\)$`))?.[1] ?? []),
        ),
      ),
    ];
    const answer = templates.find((t) => t.slug === "bankruptcy" && /Chapter 7 and Chapter 13/.test(t.q))!.a;
    expect(listed(7)).toHaveLength(1);
    expect(listed(13)).toHaveLength(1);
    expect(answer).toContain(`${listed(7)[0]} for Chapter 7 and ${listed(13)[0]} for Chapter 13`);
  });
});

describe("the list that ends with a note about fee lines holds fees and the two pricing inputs only", () => {
  it.each(CATEGORIES.map((c) => [c.slug] as const))("%s", async (slug) => {
    const html = await renderPage(StateCategoryPage as never, { state: "ohio", slug: `${slug}-cost` } as never);
    expect(main(html)).not.toMatch(/Fee arrangement \(hourly/);
  });
});

describe("the ranks on a page agree with what the page says about them", () => {
  it("the 51-place denominator is claimed for ranks among states, since the matter ranks are out of 7", () => {
    const v = collect((p) => {
      const text = datasetSentences(p.ctx).join(" ");
      return text.includes(`Every rank among states on this page is out of ${seedTable(p.category, "moderate").length}:`) && !/Every rank on this page/.test(text)
        ? []
        : [text.slice(-160)];
    });
    expect(v).toEqual([]);
  });

  it("the thirds are counted from the ranks printed in the matter table", () => {
    let tallied = 0;
    const v = collect((p) => {
      const ranks = CATEGORIES.map((c) => {
        const table = seedTable(c.slug, "moderate");
        return strictRank(table, table.find((r) => r.code === p.code)!.median);
      });
      const shown = p.ctx.categoryTable.map((r) => r.rank);
      const upper = ranks.filter((r) => r <= 17).length;
      const lower = ranks.filter((r) => r >= 35).length;
      const text = stateShapeSentences(p.ctx, p.label).join(" ");
      const out: string[] = [];
      if ([...shown].sort().join() !== [...ranks].sort().join()) out.push(`table prints ${shown.join()}`);
      const said = text.match(/, (none|\d+) ranks? it in the upper third of the states, (none|\d+) in the lower third and (none|\d+) in between/);
      const n = (s: string) => (s === "none" ? 0 : Number(s));
      if (said) {
        tallied++;
        if (n(said[1]!) !== upper || n(said[2]!) !== lower || n(said[3]!) !== 8 - upper - lower) out.push(`${said[0]} but ${upper} and ${lower}`);
      } else if (/Every one of the 8/.test(text) ? upper !== 8 : /All 8 tracked matter types place/.test(text) ? lower !== 8 : true) {
        out.push(`no count of thirds: ${text.slice(0, 200)}`);
      }
      return out;
    });
    expect(v).toEqual([]);
    expect(tallied).toBeGreaterThan(200);
  });

  it("Iowa, tied for 34th on one matter, counts it in between", () => {
    const iowa = PAGES.filter((p) => p.code === "IA");
    for (const p of iowa) {
      expect(stateShapeSentences(p.ctx, p.label).join(" "), pageKey(p)).toContain("none ranks it in the upper third of the states, 4 in the lower third and 4 in between");
    }
    expect(money("$1,000")).toBe(1000);
  });
});
