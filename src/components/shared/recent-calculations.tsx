"use client";

/** Sensitive site: the list holds calc_type and date only, never a result or an input. */

import { useEffect, useState } from "react";
import Link from "next/link";
import { getRecentCalculations, onDataCleared } from "@/lib/hooks/use-calculator-persistence";
import { CATEGORY_MAP } from "@/lib/constants/categories";
import { STANDALONE_LINK } from "@/lib/utils/styles";

interface RecentEntry {
  calcType: string;
  date: string;
}

function formatRelativeDate(iso: string): string {
  const date = new Date(iso);
  if (Number.isNaN(date.getTime())) return "";
  return date.toLocaleDateString("en-US", { month: "short", day: "numeric" });
}

function resolveEntry(calcType: string): { label: string; href: string } | null {
  const category = CATEGORY_MAP.get(calcType);
  if (category) {
    return { label: `${category.displayName} Cost`, href: "/" };
  }
  if (calcType === "settlement_estimator") {
    return { label: "Settlement Net Estimator", href: "/settlement-estimator" };
  }
  if (calcType === "compare") {
    return { label: "Compare Legal Costs", href: "/compare" };
  }
  return null;
}

export function RecentCalculations() {
  const [entries, setEntries] = useState<RecentEntry[]>([]);

  // localStorage is read after mount, so the server and client markup agree.
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setEntries(getRecentCalculations());
    return onDataCleared(() => setEntries([]));
  }, []);

  if (entries.length === 0) return null;

  return (
    <section className="mt-8" aria-labelledby="recent-calculations-heading">
      <h2 id="recent-calculations-heading" className="text-base font-semibold text-slate-900">
        Recent calculations
      </h2>
      <ul className="flex flex-wrap gap-x-6">
        {entries.map((entry) => {
          const resolved = resolveEntry(entry.calcType);
          if (!resolved) return null;
          return (
            <li key={entry.calcType}>
              <Link href={resolved.href} className={STANDALONE_LINK}>
                {resolved.label}
              </Link>{" "}
              <span className="text-sm text-slate-600">{formatRelativeDate(entry.date)}</span>
            </li>
          );
        })}
      </ul>
    </section>
  );
}
