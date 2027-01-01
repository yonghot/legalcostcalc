import type { CalcMode } from "@/lib/calculator-answer";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import { STATE_MAP } from "@/lib/constants/states";
import type { PostedFees } from "@/lib/types/posted-fees";
import { lowerKeepAcronyms, proseState } from "@/lib/utils/format";
import { EXAMPLE_HOURS } from "@/lib/utils/time-cost";

/** A case title after a colon or a comma: "Chapter 7" keeps its capital. */
export function titleInSentence(title: string): string {
  return /^(?:Chapter\b|[A-Z]{2})/.test(title) ? title : title.charAt(0).toLowerCase() + title.slice(1);
}

interface AnswerCaption {
  /** "pending": the example is still shown beside another choice. */
  kind: "example" | "pending" | "yours";
  mode: CalcMode;
  category: string;
  stateCode: string;
  /** True where the page does not already say which matter and state the figure belongs to. */
  namePlace: boolean;
  /** The posted fees an example takes the middle of. */
  posted?: PostedFees | null;
}

/** The words above a figure: always what is shown, never what is selected at that moment. */
export function answerCaption({ kind, mode, category, stateCode, namePlace, posted }: AnswerCaption): string {
  const matter = CATEGORY_MAP.get(category)?.displayName ?? category;
  const state = STATE_MAP.get(stateCode)?.name ?? stateCode;
  const place = namePlace ? `${lowerKeepAcronyms(matter)} in ${proseState(state)}` : "";
  if (kind === "yours") {
    const yours = mode === "quote" ? "Your quote" : "Your numbers";
    return place ? `${yours}: ${place}` : yours;
  }
  const whose = kind === "pending" ? "Example, not your choice" : "Example, not your numbers";
  const what = mode === "quote" && posted ? `the middle of ${posted.firms} ${posted.name}` : `if the lawyer spends ${EXAMPLE_HOURS} hours`;
  return `${whose}: ${place ? `${place}, ` : ""}${what}`;
}
