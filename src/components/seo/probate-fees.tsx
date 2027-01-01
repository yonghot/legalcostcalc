import { FeeSchedule } from "@/components/shared/fee-schedule";
import { Section } from "@/components/shared/section";
import { STATES } from "@/lib/constants/states";
import { ESTATE_FEE_VERB } from "@/lib/seo/pair-text";
import { getFacts } from "@/lib/services/official-facts-service";

const ON_ESTATE = " on a $500,000 estate";

const WHAT_THE_LAW_DOES: Readonly<Record<string, string>> = {
  sets: "Set by law",
  presumes: "What the law takes as fair; another fee can be agreed",
  caps: "The most the law allows",
};

/** The estate lawyer's fee where a state's law names it; the source stands on the state's own page. */
export function ProbateFees() {
  const rows = STATES.flatMap(({ code, slug, name }) => {
    const verb = ESTATE_FEE_VERB[code];
    const amount = verb && getFacts(code, "estate-planning/probate-fee")[0]?.amount;
    return amount?.endsWith(ON_ESTATE)
      ? [{ name, amount: amount.replace(ON_ESTATE, ""), detail: WHAT_THE_LAW_DOES[verb!], href: `/${slug}#home-and-estate` }]
      : [];
  });
  return (
    <Section id="probate-fees" heading="What a probate lawyer may charge by law">
      <p className="max-w-read text-base text-slate-700">
        {`In ${rows.length} states we have read a law that names the lawyer's fee for ordinary probate work by the value of the estate. On an estate of $500,000 it comes to:`}
      </p>
      <FeeSchedule caption="The lawyer's fee for ordinary probate work on an estate of $500,000" rows={rows} className="mt-4 max-w-2xl" />
      <p className="mt-3 max-w-read text-base text-slate-700">The court&apos;s own fee and work beyond the ordinary are not in it.</p>
    </Section>
  );
}
