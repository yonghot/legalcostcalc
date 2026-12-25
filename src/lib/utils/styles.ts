/**
 * Shared Tailwind class constants — prevents copy-paste drift
 * across 20+ interactive elements.
 */

/** Standard teal focus ring for light backgrounds */
export const FOCUS_RING =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2";

/** Interactive card/link hover — teal border highlight + subtle shadow lift */
export const CARD_HOVER =
  "transition-all hover:border-teal-200 hover:shadow-sm";

/** Teal focus ring for dark (slate-900) backgrounds (footer) */
export const FOCUS_RING_DARK =
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-teal-500 focus-visible:ring-offset-2 focus-visible:ring-offset-slate-900";

export const PAGE_WIDTH = "mx-auto w-full max-w-6xl px-4 sm:px-6 lg:px-8";

export const TEXT_LINK = `rounded-sm text-teal-700 underline underline-offset-2 hover:text-teal-800 ${FOCUS_RING}`;

/** A link alone on its line: a 44px target. The padding keeps two-line links as far apart as one-line ones. */
export const STANDALONE_LINK = `inline-flex min-h-11 items-center py-2 ${TEXT_LINK}`;

export const BUTTON_OUTLINE = `inline-flex min-h-11 items-center justify-center rounded-md border border-slate-300 bg-white px-4 py-2 text-base font-medium text-slate-900 transition-colors hover:border-slate-400 hover:bg-slate-50 ${FOCUS_RING}`;

/** Share, copy, print, "Change": a button that looks like a text link. */
export const BUTTON_TEXT = `inline-flex min-h-11 cursor-pointer items-center text-sm ${TEXT_LINK}`;
