import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { revealAnswer } from "@/lib/utils/reveal-answer";

const page = { wide: false, top: 900, moves: [] as (string | undefined)[] };
const el = {
  getBoundingClientRect: () => ({ top: page.top }),
  scrollIntoView: (o: ScrollIntoViewOptions) => void page.moves.push(o.behavior),
} as unknown as HTMLElement;

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(page, { wide: false, top: 900, moves: [] });
  vi.stubGlobal("window", { innerHeight: 740, matchMedia: () => ({ matches: page.wide }) });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("the answer comes into view on a busy device too", () => {
  it("in one move, after the render that may fold a line away, and the page is left alone after that", () => {
    revealAnswer({ current: el });
    vi.advanceTimersByTime(99);
    expect(page.moves).toEqual([]);
    vi.advanceTimersByTime(2000);
    expect(page.moves).toEqual(["instant"]);
  });

  it("does not move at all when the answer already stands beside the form", () => {
    Object.assign(page, { wide: true, top: 80 });
    revealAnswer({ current: el });
    vi.advanceTimersByTime(1000);
    expect(page.moves).toEqual([]);
  });
});
