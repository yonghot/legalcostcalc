import { DivorceFactCell, FILING_FEE_SCOPE } from "@/components/seo/divorce-fact-cell";
import { proseState } from "@/lib/utils/format";
import type { DivorceCourtFacts } from "@/lib/services/divorce-court-facts-service";

export function StateDivorceFacts({ stateName, facts }: { stateName: string; facts: DivorceCourtFacts }) {
  return (
    <section className="py-8" aria-labelledby="divorce-court-facts">
      <div className="mx-auto max-w-5xl px-4 sm:px-6 lg:px-8">
        <h2 id="divorce-court-facts" className="text-xl font-semibold text-slate-900">
          Divorce court filing fee and residency in {proseState(stateName)}
        </h2>
        <p className="mt-2 text-sm text-slate-600">
          Each entry gives a short summary, the text quoted from the official page linked below
          it, and the date that page was read. An entry marked Not verified has no figure.
          {facts.filingFee.status !== "not-verified" && ` ${FILING_FEE_SCOPE}`}
        </p>
        <dl className="mt-4 grid gap-4 sm:grid-cols-2">
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <dt className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Court filing fee
            </dt>
            <dd>
              <DivorceFactCell fact={facts.filingFee} />
            </dd>
          </div>
          <div className="rounded-lg border border-slate-200 bg-white p-4">
            <dt className="mb-2 text-xs font-semibold uppercase tracking-wide text-slate-500">
              Residency requirement
            </dt>
            <dd>
              <DivorceFactCell fact={facts.residency} />
            </dd>
          </div>
        </dl>
      </div>
    </section>
  );
}
