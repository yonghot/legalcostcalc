import { Metadata } from "next";
import { Disclaimer, DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { Breadcrumbs } from "@/components/seo/breadcrumbs";
import { MethodNote } from "@/components/seo/method-note";
import { WebPageSchema } from "@/components/seo/web-page-schema";
import { Shield, Database, Scale, RefreshCw } from "lucide-react";
import Link from "next/link";
import { SITE_NAME, buildMeta } from "@/lib/seo";
import { UpdatedBadge } from "@/components/shared/updated-badge";
import { getFamilyDate } from "@/lib/content-dates";
import { PUBLISHER } from "@/lib/constants/publisher";

export const metadata: Metadata = buildMeta({
  title: "About LegalCostCalc: Our Data Sources & Methodology",
  description:
    "Learn how LegalCostCalc provides transparent legal cost estimates across all 50 US states. Our methodology, reference sources, and how to request a correction.",
  path: "/about",
  skipFit: true,
});

export default function AboutPage() {
  const dateRecord = getFamilyDate("page:about");

  return (
    <div>
      <WebPageSchema
        type="AboutPage"
        name="About LegalCostCalc"
        description="Learn how LegalCostCalc provides transparent legal cost estimates across all 50 US states."
        path="/about"
        dateModified={dateRecord?.date}
      />
      <BreadcrumbSchema
        items={[
          { name: "Home", href: "/" },
          { name: "About", href: "/about" },
        ]}
      />
      <section className="bg-gradient-to-b from-teal-50 to-white py-16 sm:py-20">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <DisclaimerNote />

          <Breadcrumbs
            className="mt-8"
            items={[
              { name: "Home", href: "/" },
              { name: "About", href: "/about" },
            ]}
          />

          <div className="mt-4">
            <UpdatedBadge record={dateRecord} style="day" className="mb-3" />
            <h1 className="text-3xl font-bold tracking-tight text-slate-900 sm:text-4xl">
              About LegalCostCalc
            </h1>
            <p className="mt-3 max-w-3xl text-lg text-slate-600">
              We provide transparent, data-driven legal cost estimates to help Americans
              understand what legal services cost in their state.
            </p>
          </div>
        </div>
      </section>

      <section className="py-16">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <div className="grid gap-8 lg:grid-cols-2">
            <div className="space-y-8">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100">
                    <Scale className="h-5 w-5 text-teal-600" aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-semibold text-slate-900">Our Mission</h2>
                </div>
                <p className="mt-3 text-slate-600">
                  LegalCostCalc provides modeled cost ranges for common legal matters across
                  all 50 states and the District of Columbia, each shown with its sources and date.
                </p>
              </div>

              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100">
                    <Database className="h-5 w-5 text-teal-600" aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-semibold text-slate-900">Our Data Sources</h2>
                </div>
                <p className="mt-3 text-slate-600">
                  Our cost estimates are illustrative estimates modeled from published
                  national fee guides and rate surveys. Key reference
                  sources include:
                </p>
                <ul className="mt-3 space-y-2 text-sm text-slate-600">
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-teal-500" />
                    <span>
                      <a
                        href="https://www.bls.gov/ooh/legal/lawyers.htm"
                        className="underline hover:text-teal-600"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Bureau of Labor Statistics (BLS) — Lawyers Occupational Outlook
                      </a>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-teal-500" />
                    <span>
                      <a
                        href="https://www.clio.com/resources/legal-trends/compare-lawyer-rates/"
                        className="underline hover:text-teal-600"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Clio Legal Trends Report — Lawyer Rate Benchmarks
                      </a>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-teal-500" />
                    <span>
                      <a
                        href="https://www.uscourts.gov/court-programs/bankruptcy/bankruptcy-basics"
                        className="underline hover:text-teal-600"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        U.S. Courts — Bankruptcy Basics &amp; Fee Schedule
                      </a>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-teal-500" />
                    <span>
                      <a
                        href="https://www.uscis.gov/forms/filing-fees"
                        className="underline hover:text-teal-600"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        USCIS — Immigration Filing Fees
                      </a>
                    </span>
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="mt-1 h-1.5 w-1.5 flex-shrink-0 rounded-full bg-teal-500" />
                    <span>
                      <a
                        href="https://www.nolo.com/legal-encyclopedia/ctp/cost-of-divorce.html"
                        className="underline hover:text-teal-600"
                        target="_blank"
                        rel="noopener noreferrer"
                      >
                        Nolo — Legal Cost Research &amp; Guides
                      </a>
                    </span>
                  </li>
                </ul>
                <p className="mt-3 text-slate-600">
                  Divorce court filing fees and residency requirements are not estimates. The{" "}
                  <Link href="/divorce-cost-by-state" className="underline hover:text-teal-600">
                    divorce cost by state
                  </Link>{" "}
                  table quotes each one from a state court, government or legislature page, with a
                  link to that page and the date it was read. An entry with no confirmed quote is
                  marked Not verified.
                </p>
              </div>
            </div>

            <div className="space-y-8">
              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100">
                    <Shield className="h-5 w-5 text-teal-600" aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-semibold text-slate-900">Methodology</h2>
                </div>
                <p className="mt-3 text-slate-600">
                  We present cost estimates as ranges (low, median, high) because legal costs
                  vary significantly based on case complexity, attorney experience, and local
                  market conditions.
                </p>
                <MethodNote scope="each state" className="mt-3 text-slate-600" />
                <ol className="mt-3 space-y-2 text-sm text-slate-600">
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 font-semibold text-teal-700">1.</span>{" "}
                    Start from published national fee guides and rate surveys
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 font-semibold text-teal-700">2.</span>{" "}
                    Segment by case complexity (simple, moderate, complex)
                  </li>
                  <li className="flex items-start gap-2">
                    <span className="flex-shrink-0 font-semibold text-teal-700">3.</span>{" "}
                    Publish each estimate as a range, with the public sources it draws on
                  </li>
                </ol>
              </div>

              <div>
                <div className="flex items-center gap-3">
                  <div className="flex h-10 w-10 items-center justify-center rounded-lg bg-teal-100">
                    <RefreshCw className="h-5 w-5 text-teal-600" aria-hidden="true" />
                  </div>
                  <h2 className="text-xl font-semibold text-slate-900">Data Freshness</h2>
                </div>
                <p className="mt-3 text-slate-600">
                  Each cost page shows the date its content was last updated. Legal fees change
                  over time, so treat every figure as a starting point and confirm current fees
                  with attorneys in your area.
                </p>
              </div>
            </div>
          </div>

          <div className="mt-12 rounded-lg border border-slate-200 bg-white p-6">
            <h2 className="text-lg font-semibold text-slate-900">Publisher</h2>
            <p className="mt-2 text-sm text-slate-600">
              {SITE_NAME} is published by{" "}
              <a href={PUBLISHER.url} className="underline hover:text-teal-600" rel="noopener">
                {PUBLISHER.name}
              </a>
              , an AI training and consulting company in Seoul, South Korea, opened in May 2022. The
              publisher is not a law firm.
            </p>
            <p className="mt-2 text-sm text-slate-600">{PUBLISHER.correctionText}</p>
            <p className="mt-2 text-sm text-slate-600">
              LegalCostCalc is free to use and may be funded by advertising, including Google
              AdSense. If we add affiliate links, they will be labeled. Advertising and any
              affiliate links do not influence our cost estimates.
            </p>
          </div>

          <div className="mt-6 rounded-lg border border-amber-200 bg-amber-50 p-6">
            <h2 className="text-lg font-semibold text-amber-700">Important Notice</h2>
            <p className="mt-2 text-sm text-amber-700">
              LegalCostCalc is an informational tool only. Our cost estimates are for general
              reference purposes and are not legal advice. We are not a law firm, and no
              attorney-client relationship is created by using this Site. Actual costs vary by
              case and jurisdiction. Consult a licensed attorney in your jurisdiction for
              guidance specific to your legal matter.
            </p>
          </div>
        </div>
      </section>

      <section className="py-8">
        <div className="mx-auto max-w-7xl px-4 sm:px-6 lg:px-8">
          <Disclaimer id="disclaimer" />
        </div>
      </section>
    </div>
  );
}
