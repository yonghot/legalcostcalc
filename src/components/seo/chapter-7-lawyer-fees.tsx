import { factRow } from "@/components/seo/fact-group-section";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { Section } from "@/components/shared/section";
import { STATE_MAP } from "@/lib/constants/states";
import { factsByState } from "@/lib/services/official-facts-service";

const HEADING = "What courts have said about a Chapter 7 lawyer's fee";

export function Chapter7LawyerFees() {
  const rows = [...factsByState("bankruptcy/chapter-7-lawyer-fee")].flatMap(([code, facts]) =>
    facts.map((fact) => ({
      ...factRow(fact),
      id: undefined,
      name: [STATE_MAP.get(code)!.name, fact.place].filter(Boolean).join(", "),
    })),
  );
  return (
    <Section id="chapter-7-lawyer-fee" heading={HEADING}>
      <p className="mb-3 max-w-read text-base text-slate-700">
        These are the only courts whose figure we have read. A lawyer elsewhere may charge more or less.
      </p>
      <FeeSchedule caption={HEADING} rows={rows} className="max-w-4xl" />
    </Section>
  );
}
