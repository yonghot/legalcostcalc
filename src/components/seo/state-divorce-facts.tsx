import { CountyFeeTable } from "@/components/seo/county-fee-table";
import { DivorceFactCell, FILING_FEE_SCOPE } from "@/components/seo/divorce-fact-cell";
import { Section } from "@/components/shared/section";
import { proseState } from "@/lib/utils/format";
import type { DivorceCourtFacts } from "@/lib/services/divorce-court-facts-service";

export function StateDivorceFacts({ stateName, facts }: { stateName: string; facts: DivorceCourtFacts }) {
  return (
    <Section id="divorce-court-facts" heading={`Divorce court filing fee and residency in ${proseState(stateName)}`}>
      <p className="max-w-read text-base text-slate-700">
        Each entry gives a short summary, the text quoted from the official page linked below
        it, and the date that page was read. An entry marked &quot;No official figure here yet&quot; has no figure.
        {facts.filingFee.status !== "not-verified" && ` ${FILING_FEE_SCOPE}`}
      </p>
      <dl className="mt-6 grid gap-6 sm:grid-cols-2">
        <div>
          <dt className="mb-1 text-base font-semibold text-slate-900">Court filing fee</dt>
          <dd>
            <DivorceFactCell fact={facts.filingFee} />
          </dd>
        </div>
        <div>
          <dt className="mb-1 text-base font-semibold text-slate-900">Residency requirement</dt>
          <dd>
            <DivorceFactCell fact={facts.residency} />
          </dd>
        </div>
      </dl>
      <CountyFeeTable fee={facts.filingFee} />
    </Section>
  );
}
