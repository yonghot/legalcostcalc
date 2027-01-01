import { Metadata } from "next";
import { Fragment, type ReactNode } from "react";
import Link from "next/link";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { ArticleSchema } from "@/components/seo/article-schema";
import { AuthorByline } from "@/components/shared/author-byline";
import { PageContents } from "@/components/shared/page-contents";
import { PageHeader } from "@/components/shared/page-header";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { factRow } from "@/components/seo/fact-group-section";
import { RateCredit } from "@/components/seo/rate-credit";
import { Section } from "@/components/shared/section";
import { NextSteps } from "@/components/calculator/next-steps";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { formatDate, getFamilyDate } from "@/lib/content-dates";
import type { NextStep } from "@/lib/next-steps";
import { guideFactGroup } from "@/lib/services/official-facts-service";
import { NATIONAL_LAWYER_RATE } from "@/lib/services/lawyer-rate-service";
import { PAGE_WIDTH, TEXT_LINK } from "@/lib/utils/styles";
import { DEFAULT_STATE_SLUG } from "@/lib/constants/costs";
import {
  GUIDE_UPDATED,
  GUIDE_LEAD,
  GUIDE_DESCRIPTION,
  GUIDE_FACTS,
  GUIDE_SECTIONS,
  GUIDE_SOURCES,
  GUIDE_VERIFY_NOTES,
} from "./content";

const PAGE_PATH = "/how-legal-fees-work";
const TITLE = "How Legal Fees Work: Hourly vs. Flat vs. Contingency";
const DESCRIPTION = GUIDE_DESCRIPTION;

// skipFit: a fixed, hand-written title.
export const metadata: Metadata = buildMeta({
  title: TITLE,
  description: DESCRIPTION,
  path: PAGE_PATH,
  skipFit: true,
});

const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: "How Legal Fees Work", href: PAGE_PATH },
];

const CONTENTS = GUIDE_SECTIONS.flatMap(({ id, contents }) => (contents ? [{ id, label: contents }] : []));

const RELATED: NextStep[] = [
  {
    id: "calculator",
    href: "/",
    title: "Work out a cost for your state and matter",
    hint: "Your hours times your state's average rate, or a flat fee.",
  },
  {
    id: "example_page",
    href: `/${DEFAULT_STATE_SLUG}/divorce-cost`,
    title: "California divorce: court fees and rules",
    hint: "Official figures, each with its source and the day it was read.",
  },
  {
    id: "category_hub",
    href: "/category/personal-injury",
    title: "Personal injury rules by state",
    hint: "Time limits to sue and court filing fees.",
  },
  {
    id: "about",
    href: "/about",
    title: "How the figures are read",
    hint: "The sources, the hourly rate and what we do not have.",
  },
];

/** Links shown under the section whose text they extend. */
const IN_CONTEXT_LINKS: Record<string, ReactNode> = {
  "why-costs-differ": (
    <p>
      For one matter and state, the{" "}
      <Link href="/" className={TEXT_LINK}>
        legal cost calculator
      </Link>{" "}
      multiplies your hours by the state&apos;s average hourly rate, or takes a flat fee, and adds the court&apos;s filing fee where
      it is one plain amount.
    </p>
  ),
  "hourly-billing": (
    <p>
      The{" "}
      <Link href="/category/dui" className={TEXT_LINK}>
        DUI / DWI pages by state
      </Link>{" "}
      show what a first conviction can bring. A first-time misdemeanor expected to end in a plea can be billed as a{" "}
      <a href="#flat-fees" className={TEXT_LINK}>
        flat fee
      </a>
      .
    </p>
  ),
  "flat-fees": (
    <p>
      What law firms post as a flat fee is on the pages on{" "}
      <Link href="/category/bankruptcy#posted-prices" className={TEXT_LINK}>
        bankruptcy
      </Link>
      ,{" "}
      <Link href="/category/divorce#posted-prices" className={TEXT_LINK}>
        divorce
      </Link>
      ,{" "}
      <Link href="/category/dui#posted-prices" className={TEXT_LINK}>
        a first DUI
      </Link>{" "}
      and{" "}
      <Link href="/category/estate-planning#posted-prices" className={TEXT_LINK}>
        wills and living trusts
      </Link>
      .
    </p>
  ),
  "contingency-fees": (
    <p>
      State limits on the lawyer&apos;s share are on the{" "}
      <Link href="/category/personal-injury" className={TEXT_LINK}>
        personal injury pages
      </Link>
      . To see what a settlement could leave after the share and case expenses, use the{" "}
      <Link href="/settlement-estimator" className={TEXT_LINK}>
        settlement estimator
      </Link>
      .
    </p>
  ),
  "hourly-rates": (
    <p>
      The{" "}
      <Link href="/legal-cost-statistics" className={TEXT_LINK}>
        legal cost statistics
      </Link>{" "}
      page lists official figures by state, such as small claims limits and time limits to sue, with the files to
      download. Each state page shows its average rate:{" "}
      <Link href="/#popular-states" className={TEXT_LINK}>
        choose a state
      </Link>
      .
    </p>
  ),
};

export default function HowLegalFeesWorkPage() {
  const rates = guideFactGroup();

  return (
    <div className="pb-16">
      <BreadcrumbSchema items={BREADCRUMBS} />
      <ArticleSchema
        headline={TITLE}
        description={DESCRIPTION}
        url={`${CANONICAL_ORIGIN}${PAGE_PATH}`}
        dateModified={GUIDE_UPDATED}
      />
      <DisclaimerNote />

      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title="How Legal Fees Work: Hourly vs. Flat vs. Contingency"
          lead={
            <>
              {GUIDE_LEAD} Across the US, lawyers average ${NATIONAL_LAWYER_RATE} an hour (<RateCredit />), across all
              kinds of legal work.
            </>
          }
          updated={getFamilyDate("guide")}
          style="day"
          byline={<AuthorByline lastUpdated={null} />}
        />

        <PageContents items={CONTENTS} className="mt-8" />

        <Section id="key-facts" heading="Legal fees at a glance">
          <ul data-quick-answer="true" className="max-w-read list-disc space-y-3 pl-5 text-base text-slate-700">
            {GUIDE_FACTS.map((f) => (
              <li key={f.fact}>
                <strong className="font-semibold text-slate-900">{f.fact}.</strong>{" "}
                {f.detail}{" "}
                <a href={f.sourceUrl} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                  Source
                </a>
              </li>
            ))}
          </ul>
        </Section>

        {GUIDE_SECTIONS.map((s) => (
          <Fragment key={s.id}>
            <Section id={s.id} heading={s.heading}>
              <div className="max-w-read space-y-4 text-base text-slate-700">
                {s.prose.split("\n\n").map((text) => (
                  <p key={text}>{text}</p>
                ))}
                {s.bullets && (
                  <ul className="list-disc space-y-2 pl-5">
                    {s.bullets.map((b) => (
                      <li key={b}>{b}</li>
                    ))}
                  </ul>
                )}
                {IN_CONTEXT_LINKS[s.id]}
              </div>
            </Section>
            {s.id === "hourly-rates" && (
              <Section id={rates.id} heading={rates.heading}>
                <p className="max-w-read text-base text-slate-700">
                  These are rates the government pays or accepts. They are not what a consumer pays for a lawyer.
                </p>
                <FeeSchedule caption={rates.heading} rows={rates.facts.map((fact) => factRow(fact))} className="mt-3 max-w-4xl" />
              </Section>
            )}
          </Fragment>
        ))}

        <section aria-labelledby="verify-notes" data-visit-section="verify-notes" className="mt-16 rounded-md border border-amber-200 bg-amber-50 p-4">
          <h2 id="verify-notes" className="text-base font-semibold text-amber-800">
            Rates, caps, and dollar thresholds change — verify before relying on them
          </h2>
          <ul className="mt-3 max-w-note list-disc space-y-2 pl-5 text-sm text-slate-700 [overflow-wrap:anywhere]">
            {GUIDE_VERIFY_NOTES.map((note) => (
              <li key={note}>{note}</li>
            ))}
          </ul>
        </section>

        <Section id="sources" heading="Sources">
          <ul className="max-w-note space-y-2 text-sm leading-6 text-slate-600">
            {GUIDE_SOURCES.map((src) => (
              <li key={src.url}>
                <a href={src.url} target="_blank" rel="noopener noreferrer" className={TEXT_LINK}>
                  {src.name}
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-4 max-w-note text-sm text-slate-600">
            {`Content last updated ${formatDate(GUIDE_UPDATED, "day")}. Fee rules, rates, and statutory dollar/percentage thresholds change — always confirm the current requirement with the official source before relying on it.`}
          </p>
        </Section>

        <NextSteps steps={RELATED} placement="guide" className="mt-16" />
      </div>
    </div>
  );
}
