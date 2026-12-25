import { readFileSync } from "node:fs";
import { join } from "node:path";
import { afterEach, describe, expect, it, vi } from "vitest";
import { completeHistoryEntry } from "@/components/shared/back-after-anchor";

const HREF = "https://legalcostcalc.co/california/divorce-cost#disclaimer";

function entryWith(state: unknown) {
  const replaceState = vi.fn();
  vi.stubGlobal("window", { history: { state, replaceState }, location: { href: HREF } });
  completeHistoryEntry();
  return replaceState;
}

afterEach(() => vi.unstubAllGlobals());

// Before 2026-12-25: open a cost page, click an in-page link, open another page, press Back. The address changed and the page did not.
describe("regression K59: Back returns to a page left after a click on an in-page link", () => {
  it("an entry made by a plain #link goes through replaceState, where Next adds its own state", () => {
    expect(entryWith(null)).toHaveBeenCalledExactlyOnceWith(null, "", HREF);
  });

  it("an entry that already has Next's state is left alone", () => {
    expect(entryWith({ __NA: true })).not.toHaveBeenCalled();
  });

  it("listens on every page", () => {
    expect(readFileSync(join(process.cwd(), "src/app/layout.tsx"), "utf8")).toContain("<BackAfterAnchor />");
  });
});
