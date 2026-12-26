import { Metadata } from "next";
import type { ReactNode } from "react";
import Link from "next/link";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { ArticleSchema } from "@/components/seo/article-schema";
import { AuthorByline } from "@/components/shared/author-byline";
import { PageContents } from "@/components/shared/page-contents";
import { PageHeader } from "@/components/shared/page-header";
import { Section } from "@/components/shared/section";
import { NextSteps } from "@/components/calculator/next-steps";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { formatDate, getFamilyDate } from "@/lib/content-dates";
import type { NextStep } from "@/lib/next-steps";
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
const TITLE = "How Legal Fees Work (2026): Hourly vs. Flat vs. Contingency";
const DESCRIPTION = GUIDE_DESCRIPTION;

// U-02 (부속U §4/§5) — original editorial guide, INFORMATIONAL ONLY. Explains
// fee structures and the professional-conduct rules that govern them; makes
// no claim about what a specific case will cost. Modeled on LaunchCostCalc's
// /how-to-start-an-llc guide (commit 2746a0a). Static, hand-authored content
// (skipFit — this is a fixed guide title, not a generated one, matching the
// convention already used by about/page.tsx, contact/page.tsx, and
// settlement-estimator/page.tsx for hand-crafted static titles).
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
    title: "Estimate a cost by state and matter",
    hint: "Estimated cost ranges by state, matter type, and complexity.",
  },
  {
    id: "example_page",
    href: `/${DEFAULT_STATE_SLUG}/divorce-cost`,
    title: "California divorce cost estimate",
    hint: "Three kinds of case, each with its range, fees and sources.",
  },
  {
    id: "category_hub",
    href: "/category/personal-injury",
    title: "Personal injury cost by state",
    hint: "A contingency-fee example: the amounts are case expenses, not attorney fees.",
  },
  {
    id: "about",
    href: "/about",
    title: "Where the estimates come from",
    hint: "The data sources, the method and the publisher.",
  },
];

/** Links shown under the section whose text they extend. */
const IN_CONTEXT_LINKS: Record<string, ReactNode> = {
  "why-costs-differ": (
    <p>
      Want an estimated dollar range for a specific matter and state? Use the{" "}
      <Link href="/" className={TEXT_LINK}>
        legal cost calculator
      </Link>{" "}
      — it gives a modeled estimate by state, matter type, and complexity. Personal injury figures cover case
      expenses only, and real estate closing figures cover attorney fees only.
    </p>
  ),
  "hourly-billing": (
    <p>
      Our{" "}
      <Link href="/category/dui" className={TEXT_LINK}>
        DUI / DWI cost estimates by state
      </Link>{" "}
      carry hourly rates, but they are neither plea prices nor trial prices. A first-time misdemeanor expected to end in a
      plea is commonly billed as a{" "}
      <a href="#flat-fees" className={TEXT_LINK}>
        flat fee
      </a>
      .
    </p>
  ),
  "flat-fees": (
    <p>
      Drafting a will is a classic flat-fee task:{" "}
      <Link href="/category/estate-planning" className={TEXT_LINK}>
        estate planning cost by state
      </Link>{" "}
      shows modeled total-cost estimates by complexity and hourly rates, not flat-fee quotes.
    </p>
  ),
  "contingency-fees": (
    <p>
      See the contingency-fee model in practice:{" "}
      <Link href="/category/personal-injury" className={TEXT_LINK}>
        personal injury cost by state
      </Link>{" "}
      — no hourly rate, just a percentage of any recovery. To see what a settlement could net after that
      percentage and case expenses, use the{" "}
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
      page compares median estimated costs by matter type, built from the same estimates used throughout this
      site, with the data available to download.
    </p>
  ),
};

export default function HowLegalFeesWorkPage() {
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
          title="How Legal Fees Work: Hourly vs. Flat vs. Contingency (2026)"
          lead={GUIDE_LEAD}
          updated={getFamilyDate("guide")}
          style="day"
          byline={<AuthorByline lastUpdated={null} />}
        />

        <PageContents items={CONTENTS} className="mt-8" />

        <Section id="key-facts" heading="Legal fees at a glance (2026)">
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
          <Section key={s.id} id={s.id} heading={s.heading}>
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
