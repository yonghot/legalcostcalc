import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import StateHubPage from "@/app/[state]/page";
import UpdatesPage from "@/app/updates/page";
import {
  calculationBlocks,
  consistencySentence,
  escalationSentence,
  extraCalculations,
  hourlyPositionSentence,
  movementSentences,
  neighborSentence,
  premiumSentence,
  rankSentence,
  rateGroupSentences,
  stateShapeSentences,
  tempoSentence,
  tierAnalysisSentences,
  tierNeighborSentences,
} from "@/lib/seo/state-context";
import { buildStateFaq } from "@/lib/seo/state-faq";
import { getDivorceFacts } from "@/lib/services/divorce-court-facts-service";
import { STATES } from "@/lib/constants/states";
import { NAME_RE, PAGES, collect, money, nameToCode, seedTable, tierRow, type Page } from "./helpers/k4a-oracle";

const visibleText = (html: string) =>
  html.replace(/<[^>]+>/g, " ").replace(/&amp;/g, "&").replace(/&#x27;/g, "'").replace(/\s+/g, " ").replace(/ ([.,;:])/g, "$1");
const names = (text: string) => [...text.matchAll(new RegExp(NAME_RE, "g"))].map((m) => m[1]!);
const medianOf = (p: Page, name: string) => seedTable(p.category, "moderate").find((r) => r.code === nameToCode.get(name))!.median;
const rateOf = (p: Page, name: string) => seedTable(p.category, "moderate").find((r) => r.code === nameToCode.get(name))!.rate;
const page = async (state: string, slug: string) => visibleText(await renderPage(StateCategoryPage, { state, slug }));

describe("a state with the same figure is never described as below, above, up or down", () => {
  it("the five nearest states below all record strictly less, and the fall passes under the furthest of them", () => {
    let seen = 0;
    const v = collect((p) => {
      const own = tierRow(p, "moderate")!.median;
      const lower = seedTable(p.category, "moderate").filter((r) => r.median < own);
      const text = movementSentences(p.ctx, p.label).join(" ");
      const m = text.match(/Passing under the (nearest state|(\d+) nearest states) below \((.+?)\) takes a fall of more than (\$[\d,]+)\./);
      if (lower.length === 0) return m || !/There is nothing below/.test(text) ? ["claims a state below the lowest"] : [];
      if (!m) return ["fall sentence missing"];
      seen++;
      const named = names(m[3]!);
      const fifth = [...lower].sort((a, b) => b.median - a.median)[Math.min(5, lower.length) - 1]!.median;
      const nearest = lower.filter((r) => r.median >= fifth).map((r) => r.code);
      const out: string[] = [];
      if (named.map((n) => nameToCode.get(n)!).sort().join() !== nearest.sort().join() || Number(m[2] ?? 1) !== nearest.length) out.push(`names ${named}, nearest are ${nearest}`);
      const tied = named.filter((n) => medianOf(p, n) >= own);
      if (tied.length) out.push(`${tied.join(", ")} not below ${own}`);
      if (money(m[4]!) !== own - Math.min(...named.map((n) => medianOf(p, n)))) out.push("fall is wrong");
      if (/below \([^)]*\) (?:all (?:record|have)|records|has) the same/.test(text)) out.push("a tie is called below");
      return out;
    });
    expect(seen).toBeGreaterThan(300);
    expect(v).toEqual([]);
  });

  it("the neighbour sentence says 'has the same' for a tie, not 'nearest state below' or 'next state down'", () => {
    let ties = 0;
    const v = collect((p) => {
      const own = tierRow(p, "moderate")!.median;
      const text = neighborSentence(p.ctx, p.label) ?? "";
      const out: string[] = [];
      const side = (said: string, listed: string, count: string | undefined, below: boolean) => {
        const values = names(listed).map((n) => medianOf(p, n));
        if (values.length === 0 || values.some((x) => (below ? x >= own : x <= own))) out.push(`${listed} called ${said}`);
        const at = seedTable(p.category, "moderate").filter((r) => r.median === values[0]).length;
        if (Number(count ?? 1) !== at) out.push(`${said} counts ${count ?? 1}, ${at} states record ${values[0]}`);
      };
      for (const m of text.matchAll(new RegExp(`${NAME_RE} is the nearest state below`, "g"))) side("nearest state below", m[1]!, undefined, true);
      for (const m of text.matchAll(/The (\d+) nearest states below, (.+?), are at/g)) side("nearest states below", m[2]!, m[1], true);
      for (const m of text.matchAll(new RegExp(`(next state up,?|next state down is|state immediately above is) ${NAME_RE}`, "g"))) side(m[1]!, m[2]!, undefined, /down/.test(m[1]!));
      for (const m of text.matchAll(/(?:next (\d+) states (up|down)|the (\d+) states immediately (above)), (.+?), are/g)) side(`next states ${m[2] ?? m[4]}`, m[5]!, m[1] ?? m[3], m[2] === "down");
      const level = seedTable(p.category, "moderate").filter((r) => r.code !== p.code && r.median === own).map((r) => r.code);
      const said = text.match(/(?:^|\. )((?:\d+ other tracked states, )?[^.]+?) (?:has|have) the same (\$[\d,]+) as /);
      if (Boolean(said) !== level.length > 0) out.push(`${level.length} states are level but the sentence says: ${text}`);
      if (said) {
        ties++;
        const named = names(said[1]!).map((n) => nameToCode.get(n)!);
        if (named.some((code) => !level.includes(code)) || money(said[2]!) !== own) out.push(`wrong tie: ${said[0]}`);
        const count = said[1]!.match(/^(\d+) other/);
        if ((count ? Number(count[1]) : named.length) !== level.length) out.push(`tie count is not ${level.length}`);
      }
      return out;
    });
    expect(ties).toBeGreaterThan(20);
    expect(v).toEqual([]);
  });

  it("the rate sentence brackets the state with strictly higher and strictly lower rates", () => {
    const v = collect((p) => {
      const own = tierRow(p, "moderate")!.rate;
      const text = rateGroupSentences(p.ctx, p.label)[0] ?? "";
      const out: string[] = [];
      const between = text.match(new RegExp(`between ${NAME_RE} \\(.+?\\) and ${NAME_RE} \\(`));
      if (between && !(rateOf(p, between[1]!)! > own! && rateOf(p, between[2]!)! < own!)) out.push(`not between: ${text}`);
      const next = text.match(/next (?:state up is (.+?)|one down is (.+?)|(\d+) states (?:up, (.+?)|down, (.+?)), are) at \$/);
      if (Boolean(next) !== /No tracked state has a lower median rate|is the highest of the tracked states/.test(text)) out.push(`edge without its neighbours: ${text}`);
      if (next) {
        const [, oneUp, oneDown, count, severalUp, severalDown] = next;
        const up = oneUp ?? severalUp;
        const rates = names(up ?? oneDown ?? severalDown ?? "").map((n) => rateOf(p, n)!);
        if (rates.length === 0 || rates.some((r) => (up ? r <= own! : r >= own!))) out.push(`not on the side it says: ${text}`);
        const at = seedTable(p.category, "moderate").filter((r) => r.rate === rates[0]).length;
        if (Number(count ?? 1) !== at) out.push(`${at} states record that rate: ${text}`);
      }
      return out;
    });
    expect(v).toEqual([]);
  });

  it("the tier sentences call an equal neighbour level, never one side of 'between'", () => {
    const v = collect((p) =>
      tierNeighborSentences(p.ctx).flatMap((text) => {
        const m = text.match(new RegExp(`^(\\$[\\d,]+) is .+ between ${NAME_RE} \\((\\$[\\d,]+)\\) and ${NAME_RE} \\((\\$[\\d,]+)\\)`));
        return m && (m[3] === m[1] || m[5] === m[1]) ? [text] : [];
      }),
    );
    expect(v).toEqual([]);
  });
});

describe("one figure, one wording", () => {
  it("a page prints the same complexity multiple wherever it states one", async () => {
    for (const [state, slug, multiple] of [
      ["florida", "real-estate-cost", "4.1"],
      ["georgia", "real-estate-cost", "4.1"],
      ["west-virginia", "criminal-defense-cost", "7.9"],
    ] as const) {
      const text = await page(state, slug);
      const multiples = [...text.matchAll(/last is ([\d.]+) times the first|(?:costs|is) ([\d.]+)x (?:a simple one|that of a simple one)/g)].map((m) => m[1] ?? m[2]);
      expect(multiples.length, state).toBeGreaterThan(0);
      expect(new Set(multiples), state).toEqual(new Set([multiple]));
    }
  });

  it("the workload sentence shows the multiple once, without the internal 3.9x cut-off", () => {
    expect(collect((p) => (/3\.9x —|under 3\.9x/.test(escalationSentence(p.ctx, p.label) ?? "") ? ["prints the cut-off"] : []))).toEqual([]);
  });

  it("modeled rates are not described as what attorneys charge", () => {
    const texts = PAGES.map((p) => hourlyPositionSentence(p.ctx, p.label) ?? "");
    expect(texts.filter((t) => /attorneys (?:sit|rank)/.test(t))).toEqual([]);
    expect(texts.filter((t) => /modeled median rate/.test(t)).length).toBeGreaterThan(20);
  });

  it("the monthly hours name the midpoint they are divided by", () => {
    let seen = 0;
    const v = collect((p) => {
      const { duration, durationMonths } = p.ctx.tiers.moderate!;
      if (!durationMonths || !/\d-\d/.test(duration ?? "")) return [];
      seen++;
      const monthly = [
        ...extraCalculations(p.ctx, p.label).map((b) => b.body),
        tempoSentence(p.ctx, p.label) ?? "",
        ...buildStateFaq(p.ctx, p.label).map((f) => f.answer),
      ].flatMap((text) => text.split(/(?<=\.) /)).filter((text) => / a month/.test(text));
      return monthly.filter((text) => !text.includes(`${durationMonths}-month midpoint`) && !/-month midpoint of that range/.test(text));
    });
    expect(seen).toBeGreaterThan(200);
    expect(v).toEqual([]);
  });

  it("'lowest-cost quarter' is used only where the printed rank is also in the last quarter", () => {
    const v = collect((p) => {
      const claims = /lowest-cost quarter/.test(rankSentence(p.ctx, p.label));
      return claims && p.ctx.rank * 4 <= p.ctx.rankedOutOf * 3 ? [`${p.ctx.rank} of ${p.ctx.rankedOutOf}`] : [];
    });
    expect(v).toEqual([]);
  });

  it("no percentile sentence says 0th", () => {
    expect(collect((p) => (/\b0th percentile/.test(stateShapeSentences(p.ctx, p.label).join(" ")) ? ["0th percentile"] : []))).toEqual([]);
  });
});

describe("grammar of the generated sentences", () => {
  it("numbers starting with an eight, 11 and 18 take 'an'", async () => {
    const wrong = (t: string) => t.match(/\ba \$?(?:8|1[18](?!\d))[\d,.]*|\ban \$?(?!8|1[18](?!\d))\d[\d,.]*/i)?.[0];
    const generated = PAGES.flatMap((p) => [
      premiumSentence(p.ctx) ?? "",
      escalationSentence(p.ctx, p.label) ?? "",
      neighborSentence(p.ctx, p.label) ?? "",
      ...calculationBlocks(p.ctx, p.label).map((b) => b.body),
      ...tierAnalysisSentences(p.ctx, p.label, "simple"),
      ...tierAnalysisSentences(p.ctx, p.label, "complex"),
    ]);
    expect(generated.filter((t) => /\ban? \$?(?:8|1[18](?!\d))/.test(t)).length).toBeGreaterThan(20);
    expect(generated.flatMap((t) => wrong(t) ?? [])).toEqual([]);
    for (const [state, slug] of [["alabama", "criminal-defense-cost"], ["alaska", "dui-cost"], ["connecticut", "personal-injury-cost"]] as const) {
      expect(wrong(await page(state, slug)), `${state} ${slug}`).toBeUndefined();
    }
  });

  it("the matter label carries an article or plural in the consistency sentence", () => {
    const v = PAGES.map((p) => consistencySentence(p.ctx, p.label) ?? "").filter((t) => /with its \d+\w\w of \d+ on /.test(t));
    expect(v).toEqual([]);
  });

  it("headline, rate question and worked example read as English", async () => {
    expect(await page("texas", "immigration-cost")).toContain("How Much Does an Immigration Matter Cost in Texas?");
    expect(await page("alabama", "personal-injury-cost")).toContain("How Much Does a Personal Injury Case Cost in Alabama?");
    const questions = PAGES.flatMap((p) => buildStateFaq(p.ctx, p.label).map((f) => f.question));
    expect(questions.filter((q) => /(?:matter|case|closing) lawyer/.test(q))).toEqual([]);
    expect(questions).toContain("How much does an immigration lawyer charge per hour in Texas?");
    expect(questions).toContain("How much does a DUI lawyer charge per hour in Texas?");
    const iowa = await page("iowa", "dui-cost");
    expect(iowa).toMatch(/estimated range running from \$[\d,]+ to \$[\d,]+/);
    expect(iowa).not.toMatch(/running from \$[\d,]+ and/);
    expect(await page("alabama", "personal-injury-cost")).toMatch(/The estimated median case expense is \$/);
  });

  it("District of Columbia takes 'the' in headings and captions", async () => {
    const cost = await page("district-of-columbia", "divorce-cost");
    expect(cost).toContain("How Much Does a Divorce Cost in the District of Columbia?");
    expect(cost).not.toMatch(/\bin District of Columbia\b/);
    const hub = visibleText(await renderPage(StateHubPage, { state: "district-of-columbia" }));
    expect(hub).not.toMatch(/\bin District of Columbia\b/);
  });
});

describe("fees and sources", () => {
  it("every bankruptcy page lists the Chapter 7 and the Chapter 13 filing fee", async () => {
    for (const s of STATES) {
      const text = await page(s.slug, "bankruptcy-cost");
      expect(text, s.slug).toContain("Chapter 7 filing fee $338");
      expect(text, s.slug).toContain("Chapter 13 filing fee $313");
    }
  }, 30_000);

  it("the bankruptcy filing fee is not described as wholly statutory", async () => {
    const text = await page("florida", "bankruptcy-cost");
    expect(text).toContain("an amount set by statute plus charges from the federal bankruptcy court fee schedule");
    expect(text).not.toMatch(/filing fee \(set by statute/);
  });

  it("a divorce page that prints a checked fee also says what the entry covers", async () => {
    const verified = STATES.filter((s) => getDivorceFacts(s.code).filingFee.status !== "not-verified");
    expect(verified.length).toBeGreaterThan(30);
    for (const s of verified) {
      expect(await page(s.slug, "divorce-cost"), s.slug).toMatch(/A filing fee entry covers the charges stated in the source linked with it/);
    }
  });

  it("divorce facts: Michigan names parenting time, South Dakota nests no parentheses and links a page", () => {
    expect(getDivorceFacts("MI").filingFee).toMatchObject({ summary: expect.stringContaining("custody or parenting time") });
    expect(getDivorceFacts("SD").filingFee).toMatchObject({ summary: expect.stringMatching(/^[^()]+$/) });
    const residency = getDivorceFacts("SD").residency;
    expect(residency.status === "not-verified" ? [] : residency.sources.map((s) => s.url)).toEqual(["https://sdlegislature.gov/Statutes/25-4-30"]);
  });

  it("the update that prints the California fee links the court's page", async () => {
    expect(await renderPage(UpdatesPage)).toMatch(/href="https:\/\/selfhelp\.courts\.ca\.gov\/[^"]+"/);
  });
});
