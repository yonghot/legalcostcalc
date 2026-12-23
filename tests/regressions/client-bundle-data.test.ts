import { existsSync, readFileSync, readdirSync, statSync } from "node:fs";
import { dirname, join, normalize, relative } from "node:path";
import { describe, expect, it } from "vitest";
import contentDates from "@/data/content-dates.json";
import { isListedPage } from "@/lib/index-list";
import { isIndexable } from "@/lib/index-policy";
import { PAGE_INDEX } from "@/lib/page-index";

const ROOT = join(__dirname, "..", "..");
const SRC = join(ROOT, "src");
const MAX_DATA_BYTES = 4096;

const walk = (dir: string): string[] =>
  readdirSync(dir, { withFileTypes: true }).flatMap((e) =>
    e.isDirectory() ? walk(join(dir, e.name)) : /\.tsx?$/.test(e.name) ? [join(dir, e.name)] : [],
  );

function resolveImport(from: string, spec: string): string | null {
  const base = spec.startsWith("@/") ? join(SRC, spec.slice(2)) : spec.startsWith(".") ? join(dirname(from), spec) : null;
  if (!base) return null;
  const hit = [base, `${base}.ts`, `${base}.tsx`, join(base, "index.ts"), join(base, "index.tsx")].find(
    (p) => existsSync(p) && statSync(p).isFile(),
  );
  return hit ? normalize(hit) : null;
}

const VALUE_IMPORT = /(?:^|\n)\s*(?:import|export)\s+(?!type\b)(?:[^;"']*?\sfrom\s+)?["']([^"']+)["']/g;
const DYNAMIC_IMPORT = /\bimport\(\s*["']([^"']+)["']\s*\)/g;

function importsOf(file: string): string[] {
  if (file.endsWith(".json")) return [];
  const src = readFileSync(file, "utf8");
  return [...src.matchAll(VALUE_IMPORT), ...src.matchAll(DYNAMIC_IMPORT)]
    .map((m) => resolveImport(file, m[1]))
    .filter((p): p is string => p !== null);
}

function dataReachedFrom(entry: string): string[] {
  const seen = new Set([entry]);
  const queue = [entry];
  while (queue.length > 0) {
    for (const next of importsOf(queue.pop()!)) {
      if (!seen.has(next)) {
        seen.add(next);
        queue.push(next);
      }
    }
  }
  return [...seen].filter((f) => f.endsWith(".json"));
}

const clientFiles = walk(SRC).filter((f) => /^\s*["']use client["']/.test(readFileSync(f, "utf8")));

describe("browser code carries no bulk or internal data", () => {
  it("finds the client components and follows their imports", () => {
    expect(clientFiles.length).toBeGreaterThan(10);
    const chrome = clientFiles.find((f) => f.endsWith("site-chrome.tsx"))!;
    expect(dataReachedFrom(chrome).map((f) => relative(SRC, f).replace(/\\/g, "/"))).toContain("data/content-dates.json");
  });

  it("no client component pulls in a data file above 4 KB", () => {
    const heavy = clientFiles.flatMap((entry) =>
      dataReachedFrom(entry)
        .filter((f) => statSync(f).size > MAX_DATA_BYTES)
        .map((f) => `${relative(SRC, entry)} -> ${relative(SRC, f)} (${statSync(f).size} bytes)`),
    );
    expect(heavy).toEqual([]);
  });

  it("the date records shipped to browsers hold a date and a basis only", () => {
    for (const [key, record] of Object.entries(contentDates)) {
      expect(Object.keys(record).sort(), key).toEqual(["basis", "date"]);
    }
  });

  it("the browser-side page list gives the same answer as the index policy for every page", () => {
    expect(PAGE_INDEX.length).toBe(408);
    const differs = PAGE_INDEX.filter((p) => isListedPage(p.path) !== isIndexable(p.state.code, p.category.slug));
    expect(differs.map((p) => p.path)).toEqual([]);
    expect(PAGE_INDEX.some((p) => isListedPage(p.path))).toBe(true);
    expect(PAGE_INDEX.some((p) => !isListedPage(p.path))).toBe(true);
  });
});
