import { buildStatisticsAggregate } from "@/lib/seo/statistics";
import { formatCurrency, lowerKeepAcronyms } from "@/lib/utils/format";
import { HOURLY_RATE_BENCHMARK } from "@/lib/constants/benchmarks";
import { TEXT_LINK } from "@/lib/utils/styles";

export function HomeAnswer() {
  return (
    <>
      The average lawyer hourly rate was about {HOURLY_RATE_BENCHMARK.national} in{" "}
      <a href={HOURLY_RATE_BENCHMARK.sourceUrl} className={TEXT_LINK} target="_blank" rel="noopener noreferrer">
        {HOURLY_RATE_BENCHMARK.sourceLabel}
      </a>
      . The total depends on the matter, the state and how the lawyer bills.
    </>
  );
}

export function HomeMatterSpan() {
  const { categoryRows } = buildStatisticsAggregate();
  const costliest = categoryRows[0];
  const cheapest = categoryRows[categoryRows.length - 1];
  if (!costliest || !cheapest || costliest === cheapest) return null;

  return (
    <p className="max-w-read text-base text-slate-700">
      {`In our modeled estimates the average of the state medians runs from ${formatCurrency(cheapest.nationalAverage)} for ${lowerKeepAcronyms(cheapest.categoryDisplayName)} to ${formatCurrency(costliest.nationalAverage)} for ${lowerKeepAcronyms(costliest.categoryDisplayName)}.`}
    </p>
  );
}
