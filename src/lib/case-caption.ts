import { CASE_WORDS, TIER_NAMES } from "@/lib/constants/case-words";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import { STATE_MAP } from "@/lib/constants/states";
import type { Complexity } from "@/lib/types";
import { lowerKeepAcronyms, proseState } from "@/lib/utils/format";

/** A case title after a colon or a comma: "Chapter 7" keeps its capital. */
export function titleInSentence(title: string): string {
  return /^(?:Chapter\b|[A-Z]{2})/.test(title) ? title : title.charAt(0).toLowerCase() + title.slice(1);
}

interface CaseCaption {
  /** Before the visitor has agreed and pressed. */
  example: boolean;
  category: string;
  stateCode: string;
  complexity: Complexity;
  /** True where the page does not already say which matter and state the figure belongs to. */
  namePlace: boolean;
}

/** The words above a figure: always the row that is shown, never what is selected at that moment. */
export function caseCaption({ example, category, stateCode, complexity, namePlace }: CaseCaption): string {
  const title = CASE_WORDS[category]?.[complexity].title ?? `${TIER_NAMES[complexity]} case`;
  const matter = CATEGORY_MAP.get(category)?.displayName ?? category;
  const state = STATE_MAP.get(stateCode)?.name ?? stateCode;
  const place = namePlace ? `${lowerKeepAcronyms(matter)} in ${proseState(state)}, ` : "";
  return `${example ? "Example" : "Your choice"}: ${place}${titleInSentence(title)}`;
}

/** Said where a matter and state have no rows yet. */
export function collectingSentence(category: string, stateCode: string): string {
  const matter = CATEGORY_MAP.get(category)?.displayName ?? category;
  const state = STATE_MAP.get(stateCode)?.name ?? stateCode;
  return `Cost data for ${lowerKeepAcronyms(matter)} in ${proseState(state)} is currently being collected.`;
}
