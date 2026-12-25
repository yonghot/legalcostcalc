import type { RefObject } from "react";

/** Phones: the answer comes to the top under the header. From lg up it stands beside the form, and nothing moves while its number is in view. */
export function revealAnswer(answer: RefObject<HTMLElement | null>): void {
  // Measured after the next render: a line above the answer may just have folded away.
  setTimeout(() => {
    const el = answer.current;
    if (!el) return;
    const { top } = el.getBoundingClientRect();
    if (window.matchMedia("(min-width: 1024px)").matches && top >= 0 && top + 200 <= window.innerHeight) return;
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    const from = window.scrollY;
    el.scrollIntoView({ behavior: calm ? "auto" : "smooth", block: "start" });
    // A busy device starts a smooth scroll seconds late, or never.
    setTimeout(() => {
      if (window.scrollY === from) el.scrollIntoView({ behavior: "instant", block: "start" });
    }, 400);
  }, 100);
}
