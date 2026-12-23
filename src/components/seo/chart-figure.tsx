import { dateLabel, latestFamily } from "@/lib/content-dates";
import { CHART_SIZE, chartPath, type Chart } from "@/lib/seo/charts";
import { cn } from "@/lib/utils";
import { FOCUS_RING } from "@/lib/utils/styles";

interface ChartFigureProps {
  chart: Chart;
  className?: string;
}

export function ChartFigure({ chart, className }: ChartFigureProps) {
  const record = latestFamily(chart.dateKeys);
  return (
    <figure className={className}>
      <div
        role="group"
        aria-label={chart.title}
        tabIndex={0}
        className={cn("overflow-x-auto rounded-lg border border-slate-200 bg-white", FOCUS_RING)}
      >
        {/* eslint-disable-next-line @next/next/no-img-element -- prebuilt PNG at a fixed URL, nothing to optimize */}
        <img
          src={chartPath(chart)}
          width={CHART_SIZE.width}
          height={CHART_SIZE.height}
          alt={chart.alt}
          loading="lazy"
          decoding="async"
          className="h-auto w-full min-w-2xl sm:min-w-0"
        />
      </div>
      <figcaption className="mt-2 text-xs text-slate-600">
        {chart.measure}. Source: LegalCostCalc estimates modeled from published national fee guides and rate surveys.
        {record && ` ${dateLabel(record, "day")}.`}
      </figcaption>
    </figure>
  );
}
