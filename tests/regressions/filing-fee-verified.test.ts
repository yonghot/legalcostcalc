import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import { STATES } from "@/lib/constants/states";
import { CATEGORIES } from "@/lib/constants/categories";
import { getCostForPage } from "@/lib/services/cost-service";
import costsSeed from "@/data/seed/costs.json";
import { feeRow } from "@/lib/fee-lines";
import { UNVERIFIED_COURT_FEE_LINE, findVerifiedFee, isPlainAmount, verifiedFeeLine } from "@/lib/verified-fees";

const text = (html: string) =>
  html
    .replace(/<script[\s\S]*?<\/script>/g, " ")
    .replace(/<[^>]+>/g, " ")
    .replace(/&amp;/g, "&")
    .replace(/&#x27;/g, "'")
    .replace(/\s+/g, " ");

const page = async (state: string, category: string) =>
  text(await renderPage(StateCategoryPage, { state, slug: `${category}-cost` } as never));

const VERIFIED = STATES.flatMap((s) => {
  const fee = findVerifiedFee(s.code, "divorce");
  return fee ? [{ state: s, fee }] : [];
});
const VERIFIED_DIVORCE = new Set(VERIFIED.map((e) => e.state.slug));
const UNVERIFIED_STATES = STATES.filter((s) => !VERIFIED_DIVORCE.has(s.slug));
const SEED_COURT_FEE =/Court filing fee \(\$[\d,]+/;
const FEE_SHARE_SENTENCE = /\d+%\s*[–-]\s*\d+% of the [A-Za-z ]+ median/;

describe("K4: verified court filing fees", () => {
  it("every entry has an item, an amount or a set-locally note, https sources and an ISO check date", () => {
    expect(VERIFIED.length).toBeGreaterThan(25);
    expect(UNVERIFIED_STATES.length).toBeGreaterThan(0);
    for (const { state, fee } of VERIFIED) {
      if (fee.item === "Court filing fee") expect(fee.amount, state.code).toMatch(/\$\d/);
      else {
        expect(fee.item, state.code).toBe("Court filing fee, set locally");
        expect(fee.amount, state.code).not.toMatch(/[$\d]/);
      }
      expect(fee.sources.length, state.code).toBeGreaterThan(0);
      for (const s of fee.sources) expect(s.url, state.code).toMatch(/^https:\/\//);
      expect(fee.checkedOn, state.code).toMatch(/^\d{4}-\d{2}-\d{2}$/);
    }
  });

  it("only the divorce category has verified fees", () => {
    for (const c of CATEGORIES) {
      if (c.slug === "divorce") continue;
      for (const s of STATES) expect(findVerifiedFee(s.code, c.slug), `${c.slug} ${s.code}`).toBeNull();
    }
  });

  it("carries California divorce at $435–$450, $870 for a joint petition, from the California Courts self-help guide", () => {
    const ca = findVerifiedFee("CA", "divorce")!;
    expect(ca.amount).toBe("$435–$450; joint petition from $870 for both spouses, from $435 for summary dissolution");
    expect(new URL(ca.sources[0]!.url).hostname).toBe("selfhelp.courts.ca.gov");
  });
});

describe("K4: service output keeps no unsourced per-state court filing fee", () => {
  it("replaces the seed's identical national range with an unnumbered line outside verified states", async () => {
    const seedStrings = new Set(
      (costsSeed as Array<{ common_fees: string[] | null }>)
        .flatMap((r) => r.common_fees ?? [])
        .filter((f) => SEED_COURT_FEE.test(f)),
    );
    expect(seedStrings.size).toBeGreaterThan(0);
    for (const { code } of UNVERIFIED_STATES) {
      const rows = await getCostForPage("divorce", code);
      const fees = rows.flatMap((r) => r.commonFees);
      expect(fees.filter((f) => SEED_COURT_FEE.test(f)), code).toEqual([]);
      expect(fees, code).toContain(UNVERIFIED_COURT_FEE_LINE);
      expect(UNVERIFIED_COURT_FEE_LINE).not.toMatch(/[$\d]/);
    }
  });

  it("shows the verified fee on all three tiers of every verified state", async () => {
    for (const { state, fee } of VERIFIED) {
      const rows = await getCostForPage("divorce", state.code);
      expect(rows, state.code).toHaveLength(3);
      for (const row of rows) {
        expect(row.commonFees, state.code).toContain(verifiedFeeLine(fee));
        expect(row.commonFees.join(" "), state.code).not.toContain("$100-$400");
      }
    }
    expect(verifiedFeeLine(findVerifiedFee("CO", "divorce")!)).toBe("Court filing fee ($260)");
  });
});

describe("K4: which amounts can be expressed as a share of the median", () => {
  it("accepts a plain amount or range and rejects open-ended, conditional and negative values (positive control)", () => {
    const plain = (amount: string) => isPlainAmount({ item: "Court filing fee", amount, sources: [], checkedOn: "2026-12-23" });
    expect(plain("$260")).toBe(true);
    expect(plain("$435–$450")).toBe(true);
    expect(plain("up to $295")).toBe(false);
    expect(plain("$165 plus a $10 court security fee")).toBe(false);
    expect(plain("$207, with or without minor children")).toBe(false);
    expect(plain("$-5")).toBe(false);
  });
});

describe("K4: rendered divorce pages", () => {
  it.each(STATES.map((s) => [s.name, s.slug] as const))("%s divorce page prints no seed filing-fee range", async (_n, slug) => {
    const html = await page(slug, "divorce");
    expect(html).not.toMatch(/\$100\s*[–-]\s*\$400/);
    if (!VERIFIED_DIVORCE.has(slug)) expect(html).not.toMatch(/[Cc]ourt filing fee \(\$[\d,]+/);
  });

  it.each(["florida", "texas", "alabama"])("%s divorce page has no percentage-of-median fee sentence, itemised total or implied professional time", async (slug) => {
    const html = await page(slug, "divorce");
    expect(html).not.toMatch(FEE_SHARE_SENTENCE);
    expect(html).not.toMatch(/itemised lines come to/);
    expect(html).not.toMatch(/as professional time/);
    // The schedule prints the line as its name and what stood in parentheses.
    const { name, detail } = feeRow(UNVERIFIED_COURT_FEE_LINE);
    if (!VERIFIED_DIVORCE.has(slug)) expect(html).toContain(`${name} ${detail}`);
  });

  it("California divorce shows $435–$450 with its source and the check date", async () => {
    const html = await page("california", "divorce");
    expect(html).toContain("Court filing fee $435–$450; joint petition from $870 for both spouses");
    expect(html).toContain("California Courts Self-Help Guide, File divorce papers");
    expect(html).toMatch(/[Cc]hecked December 23, 2026/);
    expect(html).not.toMatch(FEE_SHARE_SENTENCE);
    expect(html).not.toMatch(/(\d+)%–\1%/);
    expect(html).not.toMatch(/itemised lines come to/);
  });

  it("the source link opens the recorded primary page", async () => {
    const raw = await renderPage(StateCategoryPage, { state: "california", slug: "divorce-cost" } as never);
    const ca = findVerifiedFee("CA", "divorce")!;
    expect(raw).toContain(`href="${ca.sources[0]!.url}"`);
  });
});

describe("K4: the rule applies to every category that carries a seed court filing fee", () => {
  const categories = [
    ...new Set(
      (costsSeed as Array<{ category: string; common_fees: string[] | null }>)
        .filter((r) => (r.common_fees ?? []).some((f) => SEED_COURT_FEE.test(f)))
        .map((r) => r.category),
    ),
  ];

  it("finds more than one affected category", () => {
    expect(categories.length).toBeGreaterThan(1);
  });

  it.each(categories)("%s page in Alabama carries no seed court filing fee range or fee share sentence", async (category) => {
    const html = await page("alabama", category);
    expect(html).not.toMatch(SEED_COURT_FEE);
    expect(html).not.toMatch(FEE_SHARE_SENTENCE);
    expect(html).not.toMatch(/itemised lines come to/);
  });
});
