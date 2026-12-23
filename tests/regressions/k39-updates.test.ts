import { describe, expect, it } from "vitest";
import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { renderPage } from "./helpers/render";
import UpdatesPage from "@/app/updates/page";
import StateHubPage from "@/app/[state]/page";
import CategoryHubPage from "@/app/category/[category]/page";
import StateCategoryPage from "@/app/[state]/[slug]/page";
import { GET } from "@/app/updates/feed.xml/route";
import sitemap from "@/app/sitemap";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { formatDate } from "@/lib/content-dates";
import { SITE_UPDATES, type SiteUpdate } from "@/lib/site-updates";
import { buildUpdatesFeed } from "@/lib/updates-feed";

const ISO = /^\d{4}-\d{2}-\d{2}$/;
const CADENCE = /\b(weekly|monthly|quarterly|biweekly|annually|regularly|periodically|every\s+(\d+|week|month|quarter|day|year|other))\b/i;

// One git spawn for all commits: a spawn per commit timed out at 5 s when the machine was loaded.
let commitDates: [string, string][] | null = null;
const commitDate = (sha: string): string | null => {
  commitDates ??= execFileSync("git", ["log", "--format=%H %cs"], { encoding: "utf8", stdio: ["ignore", "pipe", "ignore"], maxBuffer: 16 * 1024 * 1024 })
    .split("\n")
    .filter(Boolean)
    .map((l) => l.split(" ") as [string, string]);
  return commitDates.find(([hash]) => hash.startsWith(sha))?.[1] ?? null;
};

export function evidenceProblems(u: SiteUpdate): string[] {
  const problems: string[] = [];
  if (u.commits.length === 0 && u.files.length === 0) problems.push("no evidence");
  for (const sha of u.commits) {
    const d = commitDate(sha);
    if (!d) problems.push(`commit ${sha} not found`);
    else if (d > u.date) problems.push(`commit ${sha} dated ${d} is after the entry date ${u.date}`);
  }
  for (const f of u.files) {
    const path = join(process.cwd(), f.path);
    if (!existsSync(path) || !readFileSync(path, "utf8").includes(f.marker)) problems.push(`marker ${f.marker} missing in ${f.path}`);
  }
  return problems;
}

describe("K39: update list", () => {
  it("has unique ids, valid dates, newest first", () => {
    const ids = SITE_UPDATES.map((u) => u.id);
    expect(new Set(ids).size).toBe(ids.length);
    expect(SITE_UPDATES.length).toBeGreaterThan(0);
    for (const u of SITE_UPDATES) {
      expect(u.date).toMatch(ISO);
      expect(new Date(`${u.date}T00:00:00Z`).toISOString().slice(0, 10)).toBe(u.date);
    }
    const dates = SITE_UPDATES.map((u) => u.date);
    expect(dates).toEqual([...dates].sort().reverse());
  });

  it("every entry's evidence exists and is not dated after the entry", () => {
    for (const u of SITE_UPDATES) expect(evidenceProblems(u), u.id).toEqual([]);
  });

  it("promises no cadence", () => {
    for (const u of SITE_UPDATES) expect(`${u.title} ${u.body}`, u.id).not.toMatch(CADENCE);
  });

  it("positive controls: backdated entry, unknown commit and missing marker fail", () => {
    const real = SITE_UPDATES.find((u) => u.commits.length > 0)!;
    expect(evidenceProblems({ ...real, date: "2000-01-01" }).length).toBeGreaterThan(0);
    expect(evidenceProblems({ ...real, commits: ["0000000"] }).length).toBeGreaterThan(0);
    expect(evidenceProblems({ ...real, commits: [], files: [{ path: "src/data/divorce-court-facts.json", marker: "no-such-marker-xyz" }] }).length).toBeGreaterThan(0);
    expect(evidenceProblems({ ...real, commits: [], files: [] })).toContain("no evidence");
    expect("updated weekly").toMatch(CADENCE);
    expect("we review every 3 months").toMatch(CADENCE);
  });
});

describe("K39: feed, page and sitemap agree", () => {
  it("feed is Atom with one entry per update, newest date as feed updated", async () => {
    const xml = buildUpdatesFeed();
    expect(xml.startsWith('<?xml version="1.0" encoding="utf-8"?>')).toBe(true);
    expect(xml).toContain('<feed xmlns="http://www.w3.org/2005/Atom">');
    expect((xml.match(/<entry>/g) ?? []).length).toBe(SITE_UPDATES.length);
    expect((xml.match(/<\/entry>/g) ?? []).length).toBe(SITE_UPDATES.length);
    for (const u of SITE_UPDATES) {
      expect(xml).toContain(`:${u.id}</id>`);
      expect(xml).toContain(`<updated>${u.date}T00:00:00Z</updated>`);
    }
    expect(xml).toContain(`<updated>${SITE_UPDATES[0]!.date}T00:00:00Z</updated>\n  <author>`);
    expect(CADENCE.test(xml)).toBe(false);
    const res = GET();
    expect(res.headers.get("content-type")).toContain("application/atom+xml");
    expect(await res.text()).toBe(xml);
  });

  it("page renders every entry with its date and links the feed", async () => {
    const html = await renderPage(UpdatesPage);
    for (const u of SITE_UPDATES) {
      expect(html).toContain(`id="${u.id}"`);
      expect(html).toContain(`dateTime="${u.date}"`);
      expect(html).toContain(formatDate(u.date, "day"));
    }
    expect(html).toContain('href="/updates/feed.xml"');
  });

  it("K2: page and feed describe what changed, never commit hashes or repo paths", async () => {
    const html = await renderPage(UpdatesPage);
    const xml = buildUpdatesFeed();
    for (const out of [html, xml]) {
      expect(out).not.toMatch(/\bCommits?:/);
      for (const u of SITE_UPDATES) {
        for (const sha of u.commits) expect(out).not.toContain(sha);
        for (const f of u.files) expect(out).not.toContain(f.path);
      }
    }
    expect(html.replace(/<p class="mt-2 leading/, `<p>Commits: ${SITE_UPDATES[0]!.commits[0]}</p><p class="mt-2 leading`)).toMatch(/\bCommits?:/);
  });

  it("entry wording matches what the cited commits did (fresh review 2026-11-22 W1-W3)", () => {
    const byId = (id: string) => SITE_UPDATES.find((u) => u.id === id)!;
    const consent = byId("consent-controls").body;
    expect(consent).toMatch(/EEA, the UK and Switzerland/);
    expect(consent).not.toMatch(/Outside the EEA no/);
    expect(byId("forms-and-policy-pages").title).not.toMatch(/footer/i);
    expect(byId("page-dates-follow-changes").body).not.toMatch(/per-page/i);
  });

  it("the 2026-12-23 entries claim only what the pages show (fresh review 2026-12-23)", async () => {
    const text = (html: string) => html.replace(/<script[\s\S]*?<\/script>/g, " ").replace(/<[^>]+>/g, " ").replace(/\s+/g, " ");
    const sentences = (id: string) => SITE_UPDATES.find((u) => u.id === id)!.body.split(/(?<=\.) /);
    const find = (list: string[], start: string) => {
      const hit = list.find((s) => s.startsWith(start));
      expect(hit, start).toBeDefined();
      return hit!;
    };

    const facts = sentences("divorce-filing-fees-and-residency");
    const costPage = text(await renderPage(StateCategoryPage, { state: "colorado", slug: "divorce-cost" }));
    expect(costPage).toMatch(/Court filing fee \(\$260\)/);
    expect(costPage).not.toMatch(/residency requirement/i);
    const costClaim = find(facts, "Each state's divorce cost page shows ");
    expect(costClaim).toMatch(/filing fee/);
    expect(costClaim).not.toMatch(/residency|quote/i);
    expect(facts.join(" ")).not.toMatch(/divorce cost page use/);

    const hubs = sentences("hub-tables-charts-and-sources");
    expect(hubs.join(" ")).not.toMatch(/every (?:matter type|state)|all states/);
    const stateHtml = await renderPage(StateHubPage, { state: "montana" });
    const matterHtml = await renderPage(CategoryHubPage, { category: "personal-injury" });
    const headers = (html: string) => [...html.matchAll(/<th\b[^>]*scope="col"[^>]*>([\s\S]*?)<\/th>/g)].map((m) => text(m[1]!).trim()).join(" | ");
    const stateClaim = find(hubs, "Each state overview page ");
    const matterClaim = find(hubs, "Each matter overview page ");
    for (const word of ["Simple", "Moderate", "Complex", "Attorney rate"]) {
      expect(headers(stateHtml)).toContain(word);
      expect(headers(matterHtml)).toContain(word);
      expect(stateClaim.toLowerCase()).toContain(word.toLowerCase());
      expect(matterClaim.toLowerCase()).toContain(word.toLowerCase());
    }
    for (const word of ["Midpoint", "Rank"]) {
      expect(headers(stateHtml)).toContain(word);
      expect(stateClaim.toLowerCase()).toContain(word.toLowerCase());
      expect(matterClaim.toLowerCase()).not.toContain(word.toLowerCase());
    }
    expect(stateClaim).toMatch(/it covers/);
    expect(matterClaim).toMatch(/it covers/);
  });

  it("sitemap lists /updates with lastmod equal to the newest entry", () => {
    const entry = sitemap().find((e) => e.url === `${CANONICAL_ORIGIN}/updates`);
    const lastmod = entry?.lastModified instanceof Date ? entry.lastModified.toISOString().slice(0, 10) : entry?.lastModified;
    expect(lastmod).toBe(SITE_UPDATES[0]!.date);
  });
});
