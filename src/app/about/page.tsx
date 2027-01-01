import { Metadata } from "next";
import Link from "next/link";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { RateCredit } from "@/components/seo/rate-credit";
import { WebPageSchema } from "@/components/seo/web-page-schema";
import { SITE_NAME, buildMeta } from "@/lib/seo";
import { PageHeader } from "@/components/shared/page-header";
import { Section } from "@/components/shared/section";
import { getFamilyDate } from "@/lib/content-dates";
import { PUBLISHER } from "@/lib/constants/publisher";
import { MAX_STATE_SHARE, MIN_FIRMS, MIN_STATES } from "@/lib/services/posted-fees-service";
import { PAGE_WIDTH, TEXT_LINK } from "@/lib/utils/styles";

const DESCRIPTION =
  "How LegalCostCalc reads its figures: official sources with the day read, average hourly lawyer rates, posted flat fees, and what we do not have.";

export const metadata: Metadata = buildMeta({
  title: "About LegalCostCalc: how the figures are read",
  description: DESCRIPTION,
  path: "/about",
  skipFit: true,
});

const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: "About", href: "/about" },
];

const BODY = "max-w-read space-y-4 text-base text-slate-700";

export default function AboutPage() {
  const dateRecord = getFamilyDate("page:about");

  return (
    <div className="pb-16">
      <WebPageSchema
        type="AboutPage"
        name="About LegalCostCalc"
        description={DESCRIPTION}
        path="/about"
        dateModified={dateRecord?.date}
      />
      <BreadcrumbSchema items={BREADCRUMBS} />
      <DisclaimerNote />
      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title="About LegalCostCalc"
          lead="Court and agency figures with their sources, one average hourly lawyer rate per state, flat fees that law firms post, and a calculator that works from the hours or the quote you enter."
          updated={dateRecord}
          style="day"
        />

        <Section heading="How the figures are read">
          <div className={BODY}>
            <p>
              Filing fees, limits, penalties and time limits come from court, statute and agency pages. One reader takes
              each figure from the page and a second reader checks it against the same page. The link and the day it was
              read stand beside the figure.
            </p>
            <p>
              A page shows the day its figures were read, not today&apos;s date. A court or agency can change a fee
              after that day, so the linked page is the one that counts.
            </p>
          </div>
        </Section>

        <Section heading="What the hourly rate is">
          <div className={BODY}>
            <p>
              Each state has one average hourly rate, from <RateCredit />. It is an average over all kinds of legal
              work. It is not the rate of divorce, criminal or any other kind of lawyer, and not a quote from a firm.
            </p>
            <p>
              The calculator multiplies the hours you enter by that rate, or by a rate you type, or takes a flat fee
              instead. It adds the court&apos;s filing fee where it is one plain amount. Service of papers, experts and
              copies are not in the total.
            </p>
          </div>
        </Section>

        <Section heading="What the posted flat fees are">
          <div className={BODY}>
            <p>
              For a{" "}
              <Link href="/category/bankruptcy#posted-prices" className={TEXT_LINK}>
                bankruptcy
              </Link>
              , a{" "}
              <Link href="/category/divorce#posted-prices" className={TEXT_LINK}>
                divorce both spouses agree on
              </Link>
              , a{" "}
              <Link href="/category/dui#posted-prices" className={TEXT_LINK}>
                first DUI
              </Link>{" "}
              and a{" "}
              <Link href="/category/estate-planning#posted-prices" className={TEXT_LINK}>
                will or living trust
              </Link>
              , we read the flat fees that law firms post on their own websites. The rules were written down before the
              first price was read, and no price was left out for being high or low.
            </p>
            <p>
              {`A figure is shown only from at least ${MIN_FIRMS} firms in at least ${MIN_STATES} states, with no more than ${MAX_STATE_SHARE * 100}% of them in one state. Prices that only say where they start, limited offers, prices for members and pages dated 2024 or earlier are not in it. A second reader opened every page again.`}
            </p>
            <p>Firms that post their prices may not be typical of all firms. We name no firm, and none paid to be counted.</p>
          </div>
        </Section>

        <Section heading="What we do not have">
          <ul className="max-w-read list-disc space-y-2 pl-5 text-base text-slate-700">
            <li>How many hours a case takes. That number is yours, from a lawyer or a fee agreement.</li>
            <li>Hourly rates by kind of lawyer or by city.</li>
            <li>What a firm that posts no price charges, or what a whole case ends up costing.</li>
            <li>Every figure for every state. One that was not read is left out or marked as not read.</li>
          </ul>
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
              links, they will be labeled. Advertising and any affiliate links do not influence the figures shown.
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
      </div>
    </div>
  );
}
