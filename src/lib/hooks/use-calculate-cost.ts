"use client";

import { useCallback, useRef, useState } from "react";
import type { ApiResponse } from "@/lib/types";
import type { CostPair } from "@/lib/types/cost-pair";
import { useKept } from "./use-kept";

const FAILED = "Could not load the figures for this state. Please try again.";

/**
 * The rate and filing fees of the chosen matter and state: the page's own pair, or /api/costs for another.
 * A failed request leaves what is on screen in place.
 */
export function useCostPair(keepAs: string, own: CostPair | null, category: string, stateCode: string) {
  const [fetched, setFetched] = useKept<CostPair | null>(`${keepAs}|pair`, null);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const latest = useRef(0);

  const find = useCallback(
    (category: string, stateCode: string) =>
      [own, fetched].find((pair) => pair?.category === category && pair.stateCode === stateCode) ?? null,
    [own, fetched],
  );

  /** `stale`: a later choice was made while this one was loading. */
  const load = useCallback(
    async (category: string, stateCode: string): Promise<{ stale: boolean; pair: CostPair | null }> => {
      const ticket = ++latest.current;
      let pair = find(category, stateCode);
      setError(null);
      if (!pair && category && stateCode) {
        setLoading(true);
        try {
          const response = await fetch(`/api/costs?${new URLSearchParams({ category, state: stateCode })}`);
          pair = ((await response.json()) as ApiResponse<CostPair>).data;
        } catch {
          pair = null;
        }
        if (ticket !== latest.current) return { stale: true, pair: null };
        if (pair) setFetched(pair);
        else setError(FAILED);
      }
      setLoading(false);
      return { stale: false, pair };
    },
    [find, setFetched],
  );

  return { pair: find(category, stateCode), load, loading, error };
}
