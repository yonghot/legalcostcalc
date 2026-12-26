import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { INDEXABLE_PAGES, PAGE_INDEX } from "@/lib/page-index";
import { getLawyerRate } from "@/lib/services/lawyer-rate-service";
import { ownFactCount } from "@/lib/services/official-facts-service";

describe("page-index: the gate counts a state's own official figures and its rate", () => {
  it("computes an entry for every (state, category) combination", () => {
    expect(PAGE_INDEX).toHaveLength(STATES.length * CATEGORIES.length);
  });

  it("hasUniqueData is derived from the count, never hand-flagged", () => {
    for (const page of PAGE_INDEX) {
      const own = ownFactCount(page.state.code, page.category.slug) + (getLawyerRate(page.state.code) ? 1 : 0);
      expect(page.ownFigures, page.path).toBe(own);
      expect(page.hasUniqueData, page.path).toBe(own >= 2);
      expect(page.path).toBe(`/${page.state.slug}/${page.category.slug}-cost`);
    }
    expect(INDEXABLE_PAGES).toEqual(PAGE_INDEX.filter((p) => p.hasUniqueData));
  });

  it("the sitemap names no matter page below the gate", () => {
    const below = new Set(PAGE_INDEX.filter((p) => !p.hasUniqueData).map((p) => p.path));
    for (const { url } of sitemap()) expect(below.has(new URL(url).pathname), url).toBe(false);
  });
});
