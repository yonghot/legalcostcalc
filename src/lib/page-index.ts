import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { getLawyerRate } from "@/lib/services/lawyer-rate-service";
import { ownFactCount } from "@/lib/services/official-facts-service";
import type { CategoryInfo } from "@/lib/types/category";
import type { StateInfo } from "@/lib/types/state";

export * from "@/lib/modeled-figures";

/** Official figures of the state's own, the average lawyer rate counted as one. Below it a page repeats its neighbours. */
const MIN_OWN_FIGURES = 2;

export interface PageIndexEntry {
  state: StateInfo;
  category: CategoryInfo;
  /** For example "/california/divorce-cost". */
  path: string;
  ownFigures: number;
  hasUniqueData: boolean;
}

export const PAGE_INDEX: PageIndexEntry[] = STATES.flatMap((state) =>
  CATEGORIES.map((category) => {
    const ownFigures = ownFactCount(state.code, category.slug) + (getLawyerRate(state.code) ? 1 : 0);
    return {
      state,
      category,
      path: `/${state.slug}/${category.slug}-cost`,
      ownFigures,
      hasUniqueData: ownFigures >= MIN_OWN_FIGURES,
    };
  }),
);

export const INDEXABLE_PAGES: PageIndexEntry[] = PAGE_INDEX.filter((page) => page.hasUniqueData);
