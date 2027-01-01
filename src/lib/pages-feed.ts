import sitemap from "@/app/sitemap";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import { PUBLISHER } from "@/lib/constants/publisher";
import { STATE_BY_SLUG } from "@/lib/constants/states";
import { CANONICAL_ORIGIN, SITE_NAME } from "@/lib/seo";
import { escapeXml } from "@/lib/updates-feed";
import { proseState } from "@/lib/utils/format";

export const PAGES_FEED_URL = `${CANONICAL_ORIGIN}/feed.xml`;
export const WEBSUB_HUB = "https://pubsubhubbub.appspot.com/";
const WINDOW_DAYS = 45;
const DAY_MS = 86_400_000;

const SINGLE: Readonly<Record<string, string>> = {
  "/": "What a lawyer may cost: a calculator",
  "/about": `About ${SITE_NAME}`,
  "/compare": "Two states or two legal matters side by side",
  "/divorce-cost-by-state": "Divorce filing fees and waiting periods by state",
  "/chapter-7-income-limits": "Chapter 7 income limits by state",
  "/small-estate-affidavit": "Small estate affidavit by state",
  "/legal-cost-statistics": "Legal cost statistics",
  "/how-legal-fees-work": "How legal fees work",
  "/settlement-estimator": "What is left of an injury settlement",
  "/embed": "Calculators for other websites",
  "/updates": "What changed on this site",
};

export function pageLabel(path: string): string | undefined {
  if (SINGLE[path]) return SINGLE[path];
  const [first = "", second = ""] = path.slice(1).split("/");
  if (first === "category") {
    const matter = CATEGORY_MAP.get(second);
    return matter && `${matter.displayName} cost`;
  }
  const state = STATE_BY_SLUG.get(first);
  if (!state || !second) return state && `Legal costs in ${proseState(state.name)}`;
  const matter = CATEGORY_MAP.get(second.replace(/-cost$/, ""));
  return matter && `${matter.displayName} cost in ${proseState(state.name)}`;
}

const isoDay = (date: string | Date | undefined) => new Date(date ?? 0).toISOString().slice(0, 10);

// Google reads a feed next to the sitemap to learn of changed pages and takes WebSub notices for it (contracts.md K72).
export function buildPagesFeed(): string {
  const rows = sitemap()
    .map((page) => ({ url: page.url, day: isoDay(page.lastModified), priority: page.priority ?? 0 }))
    .sort((a, b) => b.day.localeCompare(a.day) || b.priority - a.priority || a.url.localeCompare(b.url));
  const newest = rows[0]!.day;
  const since = isoDay(new Date(Date.parse(newest) - WINDOW_DAYS * DAY_MS));
  const entries = rows
    .filter((row) => row.day >= since)
    .map((row) => {
      const label = pageLabel(new URL(row.url).pathname);
      if (!label) throw new Error(`pages feed: no label for ${row.url}`);
      return `  <entry>
    <id>${escapeXml(row.url)}</id>
    <title>${escapeXml(label)}</title>
    <updated>${row.day}T00:00:00Z</updated>
    <link rel="alternate" type="text/html" href="${escapeXml(row.url)}"/>
  </entry>`;
    })
    .join("\n");
  return `<?xml version="1.0" encoding="utf-8"?>
<feed xmlns="http://www.w3.org/2005/Atom">
  <id>${PAGES_FEED_URL}</id>
  <title>${escapeXml(SITE_NAME)}: new and changed pages</title>
  <updated>${newest}T00:00:00Z</updated>
  <author><name>${escapeXml(PUBLISHER.name)}</name></author>
  <link rel="self" type="application/atom+xml" href="${PAGES_FEED_URL}"/>
  <link rel="hub" href="${WEBSUB_HUB}"/>
  <link rel="alternate" type="text/html" href="${CANONICAL_ORIGIN}"/>
${entries}
</feed>
`;
}
