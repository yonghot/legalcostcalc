/**
 * tests/u05-internal-circulation.test.ts
 *
 * U-05 (부속U §4/§5) — guide<->calculator<->statistics internal-link
 * circulation, on top of Wave B's U-02 guide. Builds on (does not duplicate)
 * tests/guide-how-legal-fees-work.test.ts's existing "links to the
 * calculator and at least one real spoke page" check, which only asserted
 * the end-of-page "Related tools" list.
 *
 * Acceptance under test (부속U §4 U-05 사양 + this wave's task spec):
 *   - Guide -> estimates: >=3 IN-CONTEXT deep links (rendered directly
 *     below the relevant body section's own prose, not just in a footer
 *     link dump) to category hubs (K46: never to a noindexed cost page).
 *   - Guide -> statistics: >=1 in-context link to /legal-cost-statistics.
 *   - No-fabrication guardrail: every in-context hub target is a real matter
 *     type with at least one cost page the index policy keeps.
 *   - Calculator -> guide: the result area (CostResult) links back to
 *     /how-legal-fees-work (>=1).
 *   - Sitemap lastmod for the guide reflects the guide's own real
 *     verification date (GUIDE_UPDATED), not the unrelated cost-dataset
 *     the retired global DATA_VERSION_DATE (U-03).
 */
import { describe, it, expect, vi } from "vitest";
import { createElement } from "react";
import type { ReactNode } from "react";
import { renderToStaticMarkup } from "react-dom/server";

vi.mock("next/navigation", () => ({
  usePathname: () => "/how-legal-fees-work",
  notFound: () => {
    throw new Error("notFound() must not be reached in this test");
  },
}));

vi.mock("next/link", async () => {
  const { createElement: h } = await import("react");
  return {
    default: ({
      href,
      children,
      className,
    }: {
      href: string;
      children?: ReactNode;
      className?: string;
    }) => h("a", { href, className }, children),
  };
});

import HowLegalFeesWorkPage from "@/app/how-legal-fees-work/page";
import { GUIDE_SECTIONS, GUIDE_UPDATED } from "@/app/how-legal-fees-work/content";
import { CostResult } from "@/components/calculator/cost-result";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import { INDEXED_PAGES } from "@/lib/index-policy";
import sitemap from "@/app/sitemap";

const IN_CONTEXT_MATTERS = ["dui", "estate-planning", "personal-injury"];
const STATISTICS_PATH = "/legal-cost-statistics";

const linkTo = (path: string) => new RegExp(`href="${path}(#[a-z-]+)?"`);

describe("U-05 — guide -> calculator/statistics in-context deep links", () => {
  const html = renderToStaticMarkup(createElement(HowLegalFeesWorkPage));

  it("renders >=3 distinct in-context links to category hubs", () => {
    for (const slug of IN_CONTEXT_MATTERS) expect(html.search(linkTo(`/category/${slug}`)), slug).toBeGreaterThan(-1);
  });

  it("every in-context hub is a real matter type with a cost page the index policy keeps — no fabrication", () => {
    for (const slug of IN_CONTEXT_MATTERS) {
      expect(CATEGORY_MAP.get(slug), slug).toBeDefined();
      expect(INDEXED_PAGES.some((p) => p.category.slug === slug), slug).toBe(true);
    }
  });

  it("renders an in-context link to the statistics page", () => {
    expect(html).toContain(`href="${STATISTICS_PATH}"`);
  });

  it("the calculator/statistics in-context links are embedded WITHIN body sections, not only in the end-of-page next steps (positional check: each link appears before its section's own heading text is followed by the NEXT section's heading)", () => {
    // Locate each target link's index and confirm at least one occurrence
    // falls strictly before the next steps at the end (i.e. inside the
    // body-section flow above them).
    const nextStepsIdx = html.indexOf('data-next-step="guide"');
    expect(nextStepsIdx).toBeGreaterThan(-1);

    const inBodyTargets = [...IN_CONTEXT_MATTERS.map((slug) => `/category/${slug}`), STATISTICS_PATH];
    for (const targetPath of inBodyTargets) {
      const idx = html.search(linkTo(targetPath));
      expect(idx, `${targetPath} should render in-page`).toBeGreaterThan(-1);
      expect(
        idx,
        `${targetPath} should appear before the end-of-page next steps (i.e. in-context, inside a body section)`,
      ).toBeLessThan(nextStepsIdx);
    }
  });

  it("GUIDE_SECTIONS still contains the exact headings the in-context links are keyed to (keeps the link block from silently going dark if content.ts is edited)", () => {
    const headings = GUIDE_SECTIONS.map((s) => s.heading);
    expect(headings).toContain("Hourly billing: paying for time, not for outcome");
    expect(headings).toContain("Flat fees: one price for a defined piece of work");
    expect(headings).toContain(
      "Contingency fees: the lawyer is paid only if you recover money",
    );
    expect(headings).toContain("Why the hourly rate differs by state");
  });
});

describe("U-05 — calculator -> guide link (result area)", () => {
  it("CostResult renders a link to /how-legal-fees-work", () => {
    const html = renderToStaticMarkup(
      createElement(CostResult, {
        stateName: "California",
        categoryName: "Divorce",
        categorySlug: "divorce",
        stateCode: "CA",
        stateSlug: "california",
      }),
    );
    expect(html).toContain('href="/how-legal-fees-work"');
  });

});

describe("U-03 — sitemap lastmod reflects the guide's own real verification date", () => {
  it("the guide's sitemap entry lastModified matches GUIDE_UPDATED, not the unrelated cost-dataset date", () => {
    const entries = sitemap();
    const guideEntry = entries.find((e) => e.url.endsWith("/how-legal-fees-work"));
    expect(guideEntry).toBeDefined();

    const expected = new Date(`${GUIDE_UPDATED}T00:00:00Z`);
    const actual = guideEntry!.lastModified;
    const actualDate = actual instanceof Date ? actual : new Date(actual as string);
    expect(actualDate.toISOString()).toBe(expected.toISOString());
  });
});
