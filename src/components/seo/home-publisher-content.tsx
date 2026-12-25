import { Section } from "@/components/shared/section";
import { getTierFigures } from "@/lib/page-index";
import { TEXT_LINK } from "@/lib/utils/styles";

const usd = new Intl.NumberFormat("en-US", {
  style: "currency",
  currency: "USD",
  maximumFractionDigits: 0,
});

function money(value: number): string {
  return usd.format(value);
}

export function HomePublisherContent() {
  const caSimple = getTierFigures("CA", "divorce", "simple");
  const caModerate = getTierFigures("CA", "divorce", "moderate");
  const caComplex = getTierFigures("CA", "divorce", "complex");
  const txModerate = getTierFigures("TX", "immigration", "moderate");

  if (!caSimple || !caModerate || !caComplex || !txModerate) return null;

  const caImpliedHours = caModerate.hourlyMedian
    ? Math.round(caModerate.median / caModerate.hourlyMedian)
    : null;

  return (
    <Section id="home-methodology" heading="How the estimate is built">
      <div className="max-w-read space-y-10 text-base text-slate-700">
        <div className="space-y-3">
          <p>
            Cost data for every US jurisdiction, broken down by legal category and complexity.
            Estimates modeled from publicly available legal-cost research, such as national fee
            guides and rate surveys. Each cost page shows when its content was last updated, so you
            can judge how current the estimates are.
          </p>
          <p>
            LegalCostCalc is a reference model, not a quote generator. The calculator selects a
            modeled estimate for the chosen state, legal category, and complexity tier rather than
            inventing a number from a visitor profile. Each estimate contains a low, median, and high
            figure, an hourly-rate band where the source data supports one, a typical
            duration, common fee categories, and source links. The figure is an estimated total cost,
            except that it covers case expenses for personal injury and attorney fees for a real
            estate closing. Showing a range
            is deliberate: two matters with the same label can require very different amounts of
            attorney time, filing work, discovery, expert evidence, negotiation, or court activity.
          </p>
          <p>
            The three complexity choices are descriptive buckets. “Simple” represents the lower
            part of the typical workload, “moderate” is the central comparison case, and “complex”
            represents a matter with more procedural steps or professional time. Each estimate is one modeled figure
            with no split between lawyer and court costs. The common fees listed beside it, such as filing fees,
            service costs, mediation, experts, translations, or records, can be included differently by different
            providers. A written engagement agreement is the document that determines a real fee.
          </p>
        </div>

        <div>
          <h3 className="text-xl font-bold text-slate-900">Two worked examples</h3>
          <div className="mt-3 space-y-3">
            <p>
              Example 1 — California divorce tiers.{" "}
              Our estimates show a simple-tier median of {money(caSimple.median)}, a
              moderate-tier range of {money(caModerate.low)} to {money(caModerate.high)} with a
              {" "}{money(caModerate.median)} median, and a complex-tier median of
              {" "}{money(caComplex.median)}. The calculator reports the selected tier; it does not
              average the three tiers. The distance between those medians illustrates why choosing
              a tier is a scenario comparison, not a diagnosis.
            </p>
            <p>
              Example 2 — checking the hourly figure.{" "}
              The California moderate-tier estimate uses a median hourly rate of
              {" "}{caModerate.hourlyMedian ? money(caModerate.hourlyMedian) : "not available"}.
              {caImpliedHours
                ? ` If the whole ${money(caModerate.median)} median were lawyer time at that rate, it would be roughly ${caImpliedHours} hours.`
                : " That estimate does not support an implied-hours comparison."}
              {" "}That division is a transparency check, not a forecast of billable hours, because
              the figure stands for the whole matter, not for lawyer time alone. For comparison, the Texas
              moderate immigration estimate spans {money(txModerate.low)} to {money(txModerate.high)}.
              Changing both jurisdiction and matter changes the underlying estimate itself; no claim is made
              that one state or category is universally more expensive.
            </p>
          </div>
        </div>

        <div>
          <h3 className="text-xl font-bold text-slate-900">Assumptions and limits</h3>
          <div className="mt-3 space-y-3">
            <p>
              The model assumes that public market research and fee references are useful for
              comparing broad cost bands. It cannot see a case file, local procedural posture,
              attorney experience, billing agreement, opposing party, settlement timing, available
              insurance, fee waiver, or later change in law. Contingency, flat-fee, subscription,
              limited-scope, and hourly arrangements also behave differently. For that reason the
              output is educational information and must not be read as legal advice, a prediction
              of an outcome, or a recommendation to hire or avoid a particular professional.
            </p>
            <p>
              A result near the low or high edge is not evidence that a quote is fair or unfair. A
              quote may cover work that our estimates do not, and a low initial retainer may not be
              the final bill. Items in a fee agreement include which work is covered,
              which costs are advanced separately, how often invoices are issued, what happens if
              the scope changes, and whether unused funds are refundable under the agreement.
            </p>
          </div>
        </div>

        <div>
          <h3 className="text-xl font-bold text-slate-900">Sources</h3>
          <p className="mt-3">
            Our cost figures are modeled from published fee guides and rate surveys.
            Core references include the{" "}
            <a className={TEXT_LINK} href="https://www.clio.com/resources/legal-trends/compare-lawyer-rates/" target="_blank" rel="noopener noreferrer">Clio lawyer-rate comparison</a>,{" "}
            <a className={TEXT_LINK} href="https://www.bls.gov/ooh/legal/lawyers.htm" target="_blank" rel="noopener noreferrer">U.S. Bureau of Labor Statistics lawyers profile</a>,{" "}
            <a className={TEXT_LINK} href="https://www.uscourts.gov/court-programs/bankruptcy/bankruptcy-basics" target="_blank" rel="noopener noreferrer">U.S. Courts bankruptcy information</a>, and{" "}
            <a className={TEXT_LINK} href="https://www.uscis.gov/forms/filing-fees" target="_blank" rel="noopener noreferrer">USCIS filing-fee information</a>.
            Individual result pages show the references attached to their own estimates. A later
            official fee schedule or a provider’s written terms should take precedence over the
            figures shown here.
          </p>
        </div>
      </div>
    </Section>
  );
}
