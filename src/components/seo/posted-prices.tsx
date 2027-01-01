import { Section } from "@/components/shared/section";
import { notCounted, postedFees, readDays } from "@/lib/services/posted-fees-service";
import type { PostedFees, PostedKind } from "@/lib/types/posted-fees";
import { formatCurrency, joinList } from "@/lib/utils/format";

interface Chart {
  kind: PostedKind;
  title: string;
  /** Every price from here up stands on one line. */
  top: number;
  /** How much one line spans. */
  step: number;
}

const CHARTS: Readonly<Record<string, readonly Chart[]>> = {
  bankruptcy: [
    { kind: "ch7", title: "Chapter 7, one person", top: 3000, step: 500 },
    { kind: "ch13", title: "Chapter 13", top: 6000, step: 500 },
  ],
  divorce: [
    { kind: "divorce-uncontested", title: "Both spouses agree, no minor children", top: 3000, step: 500 },
    { kind: "divorce-uncontested-kids", title: "Both spouses agree, with minor children", top: 3000, step: 500 },
  ],
  dui: [{ kind: "dui-first", title: "A first DUI", top: 5000, step: 1000 }],
  "estate-planning": [
    { kind: "will", title: "A will alone, one person", top: 1000, step: 250 },
    { kind: "will-package", title: "A will with powers of attorney and health care papers, one person", top: 2000, step: 500 },
    { kind: "trust", title: "A living trust package, one person", top: 4000, step: 500 },
  ],
};

export interface PriceLine {
  label: string;
  prices: readonly number[];
}

export function priceLines({ prices }: PostedFees, top: number, step: number): PriceLine[] {
  const lines: PriceLine[] = [];
  for (let from = Math.floor(prices[0]! / step) * step; from <= top; from += step) {
    const last = from === top;
    lines.push({
      label: last ? `${formatCurrency(from)} or more` : from === 0 ? `Under ${formatCurrency(step)}` : `${formatCurrency(from)}–${formatCurrency(from + step - 1)}`,
      prices: prices.filter((price) => price >= from && (last || price < from + step)),
    });
  }
  return lines;
}

const firms = (count: number): string => `${count} ${count === 1 ? "firm" : "firms"}`;

function leftOut(kind: PostedKind): string | null {
  const { from, withCourtFee, notSaid } = notCounted(kind);
  const reasons = [
    from > 0 && `${firms(from)} with a starting price only`,
    withCourtFee > 0 && `${firms(withCourtFee)} whose price has the court's fee in it`,
    notSaid > 0 && `${notSaid} that ${notSaid === 1 ? "does" : "do"} not say if the court's fee is in the price`,
  ].filter((reason): reason is string => Boolean(reason));
  return reasons.length > 0 ? `Not counted: ${joinList(reasons)}.` : null;
}

function PriceChart({ kind, title, top, step }: Chart) {
  const fees = postedFees(kind)!;
  return (
    <div className="min-w-0">
      <table className="w-full border-collapse">
        <caption className="pb-2 text-left text-base text-slate-900">
          <span className="font-semibold">{title}:</span> {fees.firms} firms in {fees.states} states
        </caption>
        <thead className="sr-only">
          <tr>
            <th scope="col">Posted flat fee</th>
            <th scope="col">Firms</th>
          </tr>
        </thead>
        <tbody>
          {priceLines(fees, top, step).map(({ label, prices }) => (
            <tr key={label}>
              <th scope="row" className="whitespace-nowrap py-1 pr-3 text-left text-base font-normal tabular-nums text-slate-900">
                {label}
              </th>
              <td className="w-full py-1 text-base tabular-nums text-slate-900">
                <span className="flex items-center gap-2">
                  <span aria-hidden="true" className="flex flex-wrap gap-1">
                    {prices.map((price, index) => (
                      <span
                        key={index}
                        className={`size-3 rounded-full border-2 border-teal-700 ${price >= fees.low && price <= fees.high ? "bg-teal-700" : "bg-white"}`}
                      />
                    ))}
                  </span>
                  {prices.length}
                </span>
              </td>
            </tr>
          ))}
        </tbody>
      </table>
      <p className="mt-2 text-sm text-slate-600">{leftOut(kind)}</p>
    </div>
  );
}

/** Matters whose lawyer's fee stands beside a court filing fee. */
const WITH_COURT_FEE: ReadonlySet<string> = new Set(["bankruptcy", "divorce"]);

/** The flat fees law firms post on their own websites, one dot for each firm, and how they were read. */
export function PostedPrices({ slug }: { slug: string }) {
  const charts = CHARTS[slug];
  if (!charts) return null;
  return (
    <Section id="posted-prices" heading="What law firms post as a flat fee">
      <p className="max-w-read text-base text-slate-700">
        {`Each dot is a law firm that posts a flat fee on its own website, counted once${WITH_COURT_FEE.has(slug) ? ", with the court's fee not in its price" : ""}. Filled dots are the middle half. We read every price twice, ${readDays()}.`}
      </p>
      <div className="mt-6 grid gap-10 md:grid-cols-2">
        {charts.map((chart) => (
          <PriceChart key={chart.kind} {...chart} />
        ))}
      </div>
    </Section>
  );
}
