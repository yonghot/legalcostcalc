import { describe, expect, it } from "vitest";
import { renderPage } from "./helpers/render";
import CategoryHubPage, { generateMetadata } from "@/app/category/[category]/page";
import { CATEGORIES } from "@/lib/constants/categories";
import { MATTER_TABLE_FACTS } from "@/lib/constants/fact-groups";
import { STATES } from "@/lib/constants/states";

describe("UX P1-4: a category hub states how many states its table lists", () => {
  for (const category of CATEGORIES.filter((c) => (MATTER_TABLE_FACTS[c.slug] ?? []).length > 0)) {
    it(`${category.slug}: the intro and the meta description match the table rows`, async () => {
      const html = await renderPage(CategoryHubPage, { category: category.slug });
      const body = html.match(/<tbody[\s\S]*?<\/tbody>/g)?.find((t) => t.includes(`>${STATES[0]!.name}<`)) ?? "";
      expect((body.match(/scope="row"/g) ?? []).length).toBe(STATES.length);
      expect(html.replace(/<!-- -->/g, "")).toContain("All 50 states and the District of Columbia are listed.");
      const meta = await generateMetadata({ params: Promise.resolve({ category: category.slug }) });
      expect(String(meta.description)).toContain("all 50 states and DC");
    });
  }
});
