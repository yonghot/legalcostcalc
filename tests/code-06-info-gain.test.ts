import { describe, expect, it } from "vitest";
import sitemap from "@/app/sitemap";
import { INDEXABLE_PAGES, PAGE_INDEX } from "@/lib/page-index";
import { isIndexable } from "@/lib/index-policy";

describe("CODE-06: a page needs figures of its own to be offered to search engines", () => {
  it("counts them, and keeps out of the sitemap whatever has fewer than two", () => {
    for (const entry of PAGE_INDEX) expect(entry.hasUniqueData, entry.path).toBe(entry.ownFigures >= 2);
    const urls = new Set(sitemap().map((e) => e.url));
    for (const thin of PAGE_INDEX.filter((p) => !p.hasUniqueData)) expect(urls.has(`https://legalcostcalc.co${thin.path}`), thin.path).toBe(false);
  });

  it("lists every passing page the index policy keeps, and none it drops", () => {
    const urls = new Set(sitemap().map((e) => e.url));
    for (const entry of INDEXABLE_PAGES) {
      expect(urls.has(`https://legalcostcalc.co${entry.path}`), entry.path).toBe(isIndexable(entry.state.code, entry.category.slug));
    }
  });
});
