import type { RefObject } from "react";

/** Phones: the answer comes to the top under the header. From lg up it stands beside the form, and nothing moves while its number is in view. */
export function revealAnswer(answer: RefObject<HTMLElement | null>): void {
  // Measured after the next render: a line above the answer may just have folded away.
  setTimeout(() => {
    const el = answer.current;
    if (!el) return;
    const { top } = el.getBoundingClientRect();
    if (window.matchMedia("(min-width: 1024px)").matches && top >= 0 && top + 200 <= window.innerHeight) return;
    // Never smooth: a busy device starts a smooth scroll seconds late, and with a second call as a fallback both can run and pass the answer.
    el.scrollIntoView({ behavior: "instant", block: "start" });
  }, 100);
}
