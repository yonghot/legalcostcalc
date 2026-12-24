import type { Chart } from "@/lib/seo/charts";
import { getOgAsOfLabel } from "@/lib/seo/og-freshness";

export const CHART_NOTE = "Estimates modeled from published national fee guides and rate surveys";

export const siteLine = (chart: Chart): string => ["legalcostcalc.co", getOgAsOfLabel(chart.dateKeys)].filter(Boolean).join(" · ");

export const phoneFooter = (chart: Chart): string[] => [CHART_NOTE, siteLine(chart)];
