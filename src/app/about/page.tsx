import { Metadata } from "next";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { MethodNote } from "@/components/seo/method-note";
import { WebPageSchema } from "@/components/seo/web-page-schema";
import Link from "next/link";
import { SITE_NAME, buildMeta } from "@/lib/seo";
import { PageHeader } from "@/components/shared/page-header";
import { Section } from "@/components/shared/section";
import { getFamilyDate } from "@/lib/content-dates";
import { PUBLISHER } from "@/lib/constants/publisher";
import { PAGE_WIDTH, TEXT_LINK } from "@/lib/utils/styles";

export const metadata: Metadata = buildMeta({
  title: "About LegalCostCalc: Our Data Sources & Methodology",
  description:
    "Learn how LegalCostCalc provides transparent legal cost estimates across all 50 US states. Our methodology, reference sources, and how to request a correction.",
  path: "/about",
  skipFit: true,
});

const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
];

const SOURCES = [
  { name: "Bureau of Labor Statistics (BLS) — Lawyers Occupational Outlook", url: "https://www.bls.gov/ooh/legal/lawyers.htm" },
  {
    name: "Clio Legal Trends Report — Lawyer Rate Benchmarks",
    url: "https://www.clio.com/resources/legal-trends/compare-lawyer-rates/",
  },
  {
    name: "U.S. Courts — Bankruptcy Basics & Fee Schedule",
    url: "https://www.uscourts.gov/court-programs/bankruptcy/bankruptcy-basics",
  },
  { name: "USCIS — Immigration Filing Fees", url: "https://www.uscis.gov/forms/filing-fees" },
  {
    name: "Nolo — Legal Cost Research & Guides",
    url: "https://www.nolo.com/legal-encyclopedia/ctp/cost-of-divorce.html",
  },
];

const BODY = "max-w-read space-y-4 text-base text-slate-700";

export default function AboutPage() {
  const dateRecord = getFamilyDate("page:about");

  return (
    <div className="pb-16">
      <WebPageSchema
        type="AboutPage"
        name="About LegalCostCalc"
        description="Learn how LegalCostCalc provides transparent legal cost estimates across all 50 US states."
        path="/about"
        dateModified={dateRecord?.date}
      />
      <BreadcrumbSchema items={BREADCRUMBS} />
      <DisclaimerNote />
      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title="About LegalCostCalc"
          lead="We provide transparent, data-driven legal cost estimates to help Americans understand what legal services cost in their state."
          updated={dateRecord}
          style="day"
        />

        <Section heading="Our Mission">
          <p className={BODY}>
            LegalCostCalc provides modeled cost ranges for common legal matters across all 50 states and the District of
            Columbia, each shown with its sources and date.
          </p>
        </Section>

        <Section heading="Our Data Sources">
          <div className={BODY}>
            <p>
              Our cost estimates are illustrative estimates modeled from published national fee guides and rate surveys.
              Key reference sources include:
            </p>
            <ul className="list-disc space-y-2 pl-5">
              {SOURCES.map(({ name, url }) => (
                <li key={url}>
                  <a href={url} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                    {name}
                  </a>
                </li>
              ))}
            </ul>
            <p>
              Divorce court filing fees and residency requirements are not estimates. The{" "}
              <Link href="/divorce-cost-by-state" className={TEXT_LINK}>
                divorce cost by state
              </Link>{" "}
              table quotes each one from a state court, government or legislature page, with a link to that page and the
              date it was read. An entry with no confirmed quote is marked Not verified.
            </p>
          </div>
        </Section>

        <Section heading="Methodology">
          <div className={BODY}>
            <p>
              We present cost estimates as ranges (low, median, high) because legal costs vary significantly based on case
              complexity, attorney experience, and local market conditions.
            </p>
            <MethodNote scope="each state" className="" />
            <p>
              Each estimate is one modeled figure for the whole matter. We have no split between lawyer and court costs, so
              we cannot say how much of an estimate is court fees. Where a page turns an estimate into hours, it treats the
              whole figure as lawyer time, which is arithmetic and not a count of hours billed. Two matters differ: personal
              injury figures are case expenses without the attorney&apos;s fee, and real estate figures are the attorney&apos;s
              fee without the other closing costs.
            </p>
            <ol className="list-decimal space-y-2 pl-5">
              <li>Start from published national fee guides and rate surveys</li>
              <li>Segment by case complexity (simple, moderate, complex)</li>
              <li>Publish each estimate as a range, with the public sources it draws on</li>
            </ol>
          </div>
        </Section>

        <Section heading="Data Freshness">
          <p className={BODY}>
            Each cost page shows the date its content was last updated. Legal fees change over time, so treat every figure
            as a starting point and confirm current fees with attorneys in your area.
          </p>
        </Section>

        <Section heading="Publisher">
          <div className={BODY}>
            <p>
              {SITE_NAME} is published by{" "}
              <a href={PUBLISHER.url} className={TEXT_LINK} rel="noopener">
                {PUBLISHER.name}
              </a>
              , an AI training and consulting company in Seoul, South Korea, opened in May 2022. The publisher is not a law
              firm.
            </p>
            <p>{PUBLISHER.correctionText}</p>
            <p>
              LegalCostCalc is free to use and may be funded by advertising, including Google AdSense. If we add affiliate
              links, they will be labeled. Advertising and any affiliate links do not influence our cost estimates.
            </p>
          </div>
        </Section>

        <section aria-labelledby="important-notice" className="mt-16 rounded-md border border-amber-200 bg-amber-50 p-4">
          <h2 id="important-notice" className="text-base font-semibold text-amber-800">
            Important Notice
          </h2>
          <p className="mt-2 max-w-note text-sm text-amber-800">
            LegalCostCalc is an informational tool only. Our cost estimates are for general reference purposes and are not
            legal advice. We are not a law firm, and no attorney-client relationship is created by using this Site. Actual
            costs vary by case and jurisdiction. Consult a licensed attorney in your jurisdiction for guidance specific to
            your legal matter.
          </p>
        </section>

        <div className="mt-6">
          <Disclaimer id="disclaimer" />
        </div>
      </div>
    </div>
  );
}
