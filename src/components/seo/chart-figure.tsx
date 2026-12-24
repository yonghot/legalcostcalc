import { dateLabel, latestFamily } from "@/lib/content-dates";
import { phoneFooter } from "@/lib/seo/chart-footer";
import { CHART_SIZE, chartPath, type Chart } from "@/lib/seo/charts";
import { phoneChart, phonePath } from "@/lib/seo/phone-chart";

interface ChartFigureProps {
  chart: Chart;
  className?: string;
}

export function ChartFigure({ chart, className }: ChartFigureProps) {
  const record = latestFamily(chart.dateKeys);
  const phone = phoneChart(chart, phoneFooter(chart));
  return (
    <figure className={className}>
      <picture>
        <source media="(max-width: 639px)" srcSet={phonePath(chart)} width={phone.width} height={phone.height} />
        <img
          src={chartPath(chart)}
          width={CHART_SIZE.width}
          height={CHART_SIZE.height}
          alt={chart.alt}
          loading="lazy"
          decoding="async"
          className="h-auto w-full rounded-lg border border-slate-200 bg-white"
        />
      </picture>
      <figcaption className="mt-2 text-xs text-slate-600">
        {chart.measure}. Source: LegalCostCalc estimates modeled from published national fee guides and rate surveys.
        {record && ` ${dateLabel(record, "day")}.`}
      </figcaption>
    </figure>
  );
}
