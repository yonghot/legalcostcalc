import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { revealAnswer } from "@/lib/utils/reveal-answer";

const page = { scrollY: 0, innerHeight: 740, wide: false, top: 900, moves: [] as (string | undefined)[] };
const el = {
  getBoundingClientRect: () => ({ top: page.top }),
  scrollIntoView: (o: ScrollIntoViewOptions) => void page.moves.push(o.behavior),
} as unknown as HTMLElement;

beforeEach(() => {
  vi.useFakeTimers();
  Object.assign(page, { scrollY: 0, wide: false, top: 900, moves: [] });
  vi.stubGlobal("window", {
    get scrollY() {
      return page.scrollY;
    },
    innerHeight: page.innerHeight,
    matchMedia: (q: string) => ({ matches: q.includes("min-width") && page.wide }),
  });
});
afterEach(() => {
  vi.useRealTimers();
  vi.unstubAllGlobals();
});

describe("K51-a: the answer comes into view even when a smooth scroll never starts", () => {
  it("jumps when nothing has moved 0.4 seconds later", () => {
    revealAnswer({ current: el });
    vi.advanceTimersByTime(499);
    expect(page.moves).toEqual(["smooth"]);
    vi.advanceTimersByTime(1);
    expect(page.moves).toEqual(["smooth", "instant"]);
  });

  it("leaves a scroll that has started alone", () => {
    revealAnswer({ current: el });
    vi.advanceTimersByTime(100);
    page.scrollY = 12;
    vi.advanceTimersByTime(1000);
    expect(page.moves).toEqual(["smooth"]);
  });

  it("does not move at all when the answer already stands beside the form", () => {
    Object.assign(page, { wide: true, top: 80 });
    revealAnswer({ current: el });
    vi.advanceTimersByTime(1000);
    expect(page.moves).toEqual([]);
  });
});
