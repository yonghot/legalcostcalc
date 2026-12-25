"use client";

import { useCallback, useState } from "react";
import { ApiResponse, LegalCostData } from "@/lib/types";
import { useKept } from "./use-kept";
import { useRequestTracker } from "./use-request-tracker";

interface CalculateParams {
  category: string;
  state: string;
  complexity?: string;
}

const FAILED = "Failed to calculate costs. Please try again.";

/**
 * Hook encapsulating the /api/costs fetch used by the calculator.
 * A failed request leaves the last answer (and the pair it was asked for) in place.
 */
export function useCalculateCost(keepAs: string) {
  const { loading, error, execute } = useRequestTracker();
  const [answer, setAnswer] = useKept<{ rows: LegalCostData[]; category: string; state: string } | null>(`${keepAs}|answer`, null);
  const [refused, setRefused] = useState(false);

  const calculate = useCallback(
    async ({ category, state, complexity }: CalculateParams) => {
      if (!category || !state) return { stale: false, failed: false, hasResults: false };

      const params = new URLSearchParams({
        category,
        state,
        ...(complexity && { complexity }),
      });

      setRefused(false);
      const outcome = await execute(
        async () => {
          const res = await fetch(`/api/costs?${params}`);
          return (await res.json()) as ApiResponse<LegalCostData[]>;
        },
        { errorMessage: FAILED }
      );

      if (outcome.stale) return { stale: true as const, failed: false, hasResults: false };

      if (!outcome.data || outcome.data.error || !outcome.data.data) {
        setRefused(true);
        return { stale: false as const, failed: true, hasResults: false };
      }

      const rows = outcome.data.data;
      setAnswer({ rows, category, state });
      return { stale: false as const, failed: false, hasResults: rows.length > 0 };
    },
    [execute, setAnswer]
  );

  return { loading, error: error ?? (refused ? FAILED : null), answer, calculate };
}
