import { describe, expect, it } from "vitest";
import robots from "@/app/robots";
import sitemap from "@/app/sitemap";
import { GET } from "@/app/feed.xml/route";
import { buildPagesFeed, pageLabel, PAGES_FEED_URL, WEBSUB_HUB } from "@/lib/pages-feed";

const pages = sitemap();
const dayOf = new Map(pages.map((p) => [p.url, new Date(p.lastModified!).toISOString().slice(0, 10)]));
const xml = buildPagesFeed();
const entries = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map((m) => ({
  id: m[1]!.match(/<id>(.*?)<\/id>/)![1]!,
  title: m[1]!.match(/<title>(.*?)<\/title>/)![1]!,
  updated: m[1]!.match(/<updated>(.*?)<\/updated>/)![1]!,
  href: m[1]!.match(/<link rel="alternate" type="text\/html" href="(.*?)"\/>/)![1]!,
}));

describe("K72 - /feed.xml tells search engines which pages are new or changed", () => {
  it("lists only sitemap pages, once each, under the date the sitemap gives them, newest first", () => {
    expect(entries.length).toBeGreaterThan(30);
    expect(new Set(entries.map((e) => e.id)).size).toBe(entries.length);
    for (const e of entries) {
      expect(e.href).toBe(e.id);
      expect(e.updated, e.id).toBe(`${dayOf.get(e.id)}T00:00:00Z`);
    }
    const days = entries.map((e) => e.updated);
    expect(days).toEqual([...days].sort().reverse());
  });

  it("leaves no page out that changed in the 45 days before the newest one", () => {
    const newest = Math.max(...[...dayOf.values()].map((d) => Date.parse(d)));
    const due = [...dayOf].filter(([, d]) => newest - Date.parse(d) <= 45 * 86_400_000).map(([u]) => u);
    expect(entries.map((e) => e.id).sort()).toEqual(due.sort());
  });

  it("has a name of its own for every sitemap page", () => {
    const names = pages.map((p) => pageLabel(new URL(p.url).pathname));
    expect(names.every(Boolean)).toBe(true);
    expect(new Set(names).size).toBe(names.length);
    expect(names.join(" ")).not.toMatch(/undefined|null/);
  });

  it("names itself and the hub, is well-formed, and stands in robots.txt beside the sitemap", async () => {
    expect(xml).toContain(`<link rel="self" type="application/atom+xml" href="${PAGES_FEED_URL}"/>`);
    expect(xml).toContain(`<link rel="hub" href="${WEBSUB_HUB}"/>`);
    expect(xml.replace(/&(amp|lt|gt|quot);/g, "")).not.toMatch(/&/);
    expect(robots().sitemap).toEqual([PAGES_FEED_URL.replace("feed.xml", "sitemap.xml"), PAGES_FEED_URL]);
    const res = GET();
    expect(res.headers.get("content-type")).toMatch(/^application\/atom\+xml/);
    expect(await res.text()).toBe(xml);
  });
});
