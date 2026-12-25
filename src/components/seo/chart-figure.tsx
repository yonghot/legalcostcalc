import { dateLabel, latestFamily, type FamilyDate } from "@/lib/content-dates";
import { phoneFooter } from "@/lib/seo/chart-footer";
import { CHART_SIZE, chartPath, type Chart } from "@/lib/seo/charts";
import { phoneChart, phonePath } from "@/lib/seo/phone-chart";

interface ChartFigureProps {
  chart: Chart;
  /** Off where the page shows a later date of its own; the picture still carries its month. */
  dated?: boolean;
  /** The page's own date, on pages that stay as they are when the text of the cost pages changes. */
  pageRecord?: FamilyDate;
  className?: string;
}

export function ChartFigure({ chart, dated = true, pageRecord, className }: ChartFigureProps) {
  const record = pageRecord ?? (dated && latestFamily(chart.dateKeys));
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
          className="h-auto w-full"
        />
      </picture>
      <figcaption className="mt-2 max-w-note text-sm text-slate-600">
        {chart.measure}. Source: LegalCostCalc estimates modeled from published national fee guides and rate surveys.
        {record && ` ${dateLabel(record, "day")}.`}
      </figcaption>
    </figure>
  );
}
