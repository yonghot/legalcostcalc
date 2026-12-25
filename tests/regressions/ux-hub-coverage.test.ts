import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import CategoryHubPage, { generateMetadata } from "@/app/category/[category]/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { INDEXABLE_PAGES } from "@/lib/page-index";

describe("UX P1-4: a category hub states how many states its table lists", () => {
  for (const category of CATEGORIES) {
    it(`${category.slug}: the intro and the meta description match the table rows`, async () => {
      const html = await renderPage(CategoryHubPage, { category: category.slug });
      const body = html.match(/<tbody[\s\S]*?<\/tbody>/)?.[0] ?? "";
      const rows = (body.match(/scope="row"/g) ?? []).length;
      expect(rows).toBeGreaterThan(0);
      const intro = html.match(/Compare estimated[^<]*/)?.[0] ?? "";
      const meta = await generateMetadata({ params: Promise.resolve({ category: category.slug }) });
      const description = String(meta.description);
      if (rows === STATES.length) {
        expect(intro).toContain("all 50 states and the District of Columbia");
        expect(description).toContain("all 50 states and DC");
      } else {
        const dc = INDEXABLE_PAGES.some((p) => p.category.slug === category.slug && p.state.code === "DC");
        expect(intro).toContain(dc ? `across ${rows - 1} states and the District of Columbia.` : `across ${rows} states.`);
        expect(description).toContain(dc ? `across ${rows - 1} states and DC:` : `across ${rows} states:`);
        expect(intro).not.toContain("all 50 states");
        expect(description).not.toContain("all 50 states");
      }
    });
  }
});
