import type { Metadata } from "next";
import { IncomeLineForm } from "@/components/calculator/income-line-form";
import { NextSteps } from "@/components/calculator/next-steps";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { CiteThisPage } from "@/components/seo/cite-this-page";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { IncomeLineTable } from "@/components/seo/income-line-table";
import { SoftwareApplicationSchema } from "@/components/seo/software-application-schema";
import { StateJump } from "@/components/seo/state-jump";
import { AuthorByline } from "@/components/shared/author-byline";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { PageHeader } from "@/components/shared/page-header";
import { Section } from "@/components/shared/section";
import {
  CHAPTER_7_BASICS_SOURCE,
  INCOME_FORM_SOURCE,
  INCOME_LINE_STEP,
  INCOME_LINES_FROM,
  INCOME_LINES_READ_ON,
  INCOME_LINES_SOURCE,
} from "@/lib/constants/chapter7-income";
import { familyYear, formatDate, getFamilyDate, latestContentYear } from "@/lib/content-dates";
import type { NextStep } from "@/lib/next-steps";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { citationFor } from "@/lib/seo/citation";
import { formatCurrency } from "@/lib/utils/format";
import { BUTTON_OUTLINE, PAGE_WIDTH } from "@/lib/utils/styles";

export const revalidate = 604800; // 7 days

const PAGE_PATH = "/chapter-7-income-limits";
const DATE_KEY = "page:chapter-7-income-limits";
const DATE_RECORD = getFamilyDate(DATE_KEY);
const TITLE = "Chapter 7 income limits by state";
const DESCRIPTION =
  "The income line of the Chapter 7 means test in each state, by household size, and a calculator that compares your income with it.";
const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: TITLE, href: PAGE_PATH },
];

const LAW = "https://www.govinfo.gov/content/pkg/USCODE-2023-title11/html/USCODE-2023-title11";
const COURTS = "https://www.uscourts.gov/court-programs/bankruptcy/bankruptcy-basics";
const ABUSE_LAW = { citation: "11 U.S.C. 707(b)", url: `${LAW}-chap7-subchapI-sec707.htm` };
const PRIORITY_LAW = { citation: "11 U.S.C. 507(a)", url: `${LAW}-chap5-subchapI-sec507.htm` };
const TRUSTEE_NOTES = {
  citation: "U.S. Trustee Program, line-by-line notes on the form",
  url: "https://www.justice.gov/ust/ust-regions-r08/file/means_test_issues_nash.pdf/dl",
};
const TABLE_DATES = { citation: "U.S. Trustee Program, means testing", url: "https://www.justice.gov/ust/means-testing" };
const COUNTED_IN = [
  INCOME_FORM_SOURCE,
  { citation: "11 U.S.C. 101(10A)", url: `${LAW}-chap1-sec101.htm` },
  TRUSTEE_NOTES,
  {
    citation: "a Nebraska bankruptcy court order that describes the Minnesota ruling",
    url: "https://www.govinfo.gov/content/pkg/USCOURTS-neb-8_08-bk-81388/pdf/USCOURTS-neb-8_08-bk-81388-0.pdf",
  },
];
const CHAPTER_13 = [
  { citation: "11 U.S.C. 1325(b)(4)", url: `${LAW}-chap13-subchapII-sec1325.htm` },
  { citation: "United States Courts, Chapter 13 basics", url: `${COURTS}/chapter-13-bankruptcy-basics` },
];

const NEXT: NextStep[] = [
  {
    id: "category_hub",
    href: "/category/bankruptcy",
    title: "Bankruptcy court fees and exemptions by state",
    hint: "What the court charges, and what a person filing can keep.",
  },
  {
    id: "calculator",
    href: "/",
    title: "Work out a lawyer's cost",
    hint: "Hours times your state's average rate, or a flat fee, plus the court fee.",
  },
];

const SOURCE_LINE = "mt-3 max-w-note text-sm text-slate-600";
const PROSE = "max-w-read space-y-4 text-base text-slate-700";
const TERM = "font-semibold text-slate-900";

export const metadata: Metadata = buildMeta({
  title: `Chapter 7 Income Limits by State (${familyYear(DATE_KEY) ?? latestContentYear()}): Means Test Table`,
  description: DESCRIPTION,
  path: PAGE_PATH,
  skipFit: true,
});

export default function ChapterSevenIncomeLimitsPage() {
  const from = formatDate(INCOME_LINES_FROM, "day");
  const read = `Read ${formatDate(INCOME_LINES_READ_ON, "day")}: `;

  return (
    <div className="pb-16">
      <DisclaimerNote />
      <SoftwareApplicationSchema
        name="Chapter 7 income check"
        description={DESCRIPTION}
        url={`${CANONICAL_ORIGIN}${PAGE_PATH}`}
        dateModified={DATE_RECORD?.date ?? null}
      />
      <BreadcrumbSchema items={BREADCRUMBS} />

      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title={TITLE}
          lead="Chapter 7 has no flat income limit. The court's means test first compares a household's income with a line for its state and size. At or under the line, the test ends there. Over it, expenses come off before anything is decided."
          updated={DATE_RECORD}
          style="day"
          byline={<AuthorByline lastUpdated={null} />}
        />

        <div className="mt-6">
          <IncomeLineForm />
        </div>

        <Section id="by-state" heading="The income line in each state">
          <StateJump className="mb-4" />
          <p className="max-w-read text-base text-slate-700">
            Median family income a year, for cases filed from <span className="whitespace-nowrap">{from}</span>. For a household
            over four, add{" "}
            {formatCurrency(INCOME_LINE_STEP)}{" "}
            for each person more. What counts is the state a person lives in and the table in force on the day the case is filed;
            in 2026 new ones took effect on April&nbsp;1 and December&nbsp;1.
          </p>
          <div className="mt-4">
            <IncomeLineTable caption={`Median family income by state and household size, for Chapter 7 cases filed from ${from}`} />
          </div>
          <p className={SOURCE_LINE}>
            {read}
            <FactSourceLinks sources={[INCOME_LINES_SOURCE, INCOME_FORM_SOURCE, TABLE_DATES]} />. The first also has lines for Puerto Rico, Guam, the
            Virgin Islands and the Northern Mariana Islands.
          </p>
          <a href={`${PAGE_PATH}/data.csv`} className={`mt-6 ${BUTTON_OUTLINE}`}>
            Download this table (CSV)
          </a>
          <CiteThisPage citation={citationFor(TITLE, PAGE_PATH, DATE_RECORD?.date ?? null)} />
        </Section>

        <Section id="what-counts" heading="What goes into the income figure">
          <div className={PROSE}>
            <p>
              The form takes the average of the six full months before the case is filed and multiplies it by 12. For a case filed
              on September 15, those months are March through August.
            </p>
            <dl className="space-y-4">
              <div>
                <dt className={TERM}>Counted</dt>
                <dd className="mt-1">
                  Income from every source. Pay, tips, bonuses and overtime count before any deductions, and a business or a
                  rental counts at its profit, after running costs. Pensions, alimony, child support, interest, dividends,
                  royalties and private disability pay count too, and so does money that other people regularly give for the
                  household&apos;s expenses. The U.S. Trustee Program, which checks these forms, counts unemployment benefits as
                  well, though the form lets a person list them apart as a benefit under the Social Security Act.
                </dd>
              </div>
              <div>
                <dt className={TERM}>Left out</dt>
                <dd className="mt-1">
                  Social Security benefits, payments to victims of war crimes or terrorism, and most VA and military pay for a
                  disability, a combat injury or a death in service. The U.S. Trustee Program also leaves out tax refunds and loans.
                </dd>
              </div>
              <div>
                <dt className={TERM}>A spouse</dt>
                <dd className="mt-1">
                  A spouse&apos;s income counts when the two live together, even if only one of them files. Over the line, the
                  second form then takes off some costs of the spouse who is not filing, such as that spouse&apos;s taxes. The
                  income stays out when they are legally separated or live apart for reasons other than getting past this test.
                </dd>
              </div>
              <div id="household" className="scroll-mt-20">
                <dt className={TERM}>Who is in the household</dt>
                <dd className="mt-1">
                  Not everyone counts people the same way. The U.S. Trustee Program counts the person filing, a spouse and the
                  dependents they could claim for federal taxes, with some exceptions. In 2007 a court in Minnesota counted
                  everyone who lived in the home, related or not. Where others share the home, a lawyer or a legal aid office can
                  say how the local court counts.
                </dd>
              </div>
            </dl>
          </div>
          <p className={SOURCE_LINE}>
            {read}
            <FactSourceLinks sources={COUNTED_IN} />.
          </p>
        </Section>

        <Section id="over-the-line" heading="If the income is over the line">
          <div className={PROSE}>
            <p>
              A second form, 122A-2, takes off living expenses, many of them at amounts the IRS sets, payments on secured debts such
              as a mortgage or a car loan, and debts the law puts first, such as unpaid child support and recent income taxes. What
              is left each month is added up over five years. If that is too much, the
              law presumes abuse, its word for a case the court can dismiss:
            </p>
            <FeeSchedule
              caption="What the amount left over five years means"
              rows={[
                { name: "Under $10,275", detail: "Abuse is not presumed, the same as at or under the line." },
                { name: "From $10,275 to $17,149", detail: "It depends on the debts. Abuse is presumed if the amount covers at least 25% of the unsecured debts that have no priority, such as credit cards and medical bills." },
                { name: "$17,150 or more", detail: "Abuse is presumed." },
              ]}
            />
            <p>
              A person can answer a presumption only by showing special circumstances that raise expenses or lower income and
              leave no reasonable alternative, such as a serious medical condition. Otherwise the court can dismiss the case or, if
              the person agrees, move it to Chapter 13.
            </p>
          </div>
          <p className={SOURCE_LINE}>
            {read}
            <FactSourceLinks sources={[CHAPTER_7_BASICS_SOURCE, INCOME_FORM_SOURCE, ABUSE_LAW, PRIORITY_LAW]} />.
          </p>
        </Section>

        <Section id="exceptions" heading="When the line does not settle it">
          <div className={PROSE}>
            <dl className="space-y-4">
              <div>
                <dt className={TERM}>Mostly business debts</dt>
                <dd className="mt-1">
                  The test is for people whose debts are mainly consumer debts. A home mortgage usually counts as one; most tax
                  debts do not.
                </dd>
              </div>
              <div>
                <dt className={TERM}>Military service</dt>
                <dd className="mt-1">
                  Veterans with a disability rated at 30% or more, or discharged because of a disability from their service, are not
                  tested if their debts arose mainly during active duty or homeland defense duty. Nor are reservists and National
                  Guard members called to either for 90 days or more, during that time and for 540 days after it; that exception
                  runs until December 2027 unless Congress extends it.
                </dd>
              </div>
              <div>
                <dt className={TERM}>After the test</dt>
                <dd className="mt-1">
                  Even when abuse is not presumed, a court can dismiss a case for bad faith or because of the person&apos;s finances
                  as a whole. At or under the line, only the judge or the U.S. trustee (in Alabama and North Carolina, the
                  bankruptcy administrator) can raise that. Over it, creditors can too.
                </dd>
              </div>
              <div>
                <dt className={TERM}>Chapter 13</dt>
                <dd className="mt-1">
                  The same line sets the length of the repayment plan: three years under it, unless the court allows longer, and
                  generally five at or over it.
                </dd>
              </div>
            </dl>
          </div>
          <p className={SOURCE_LINE}>
            {read}
            <FactSourceLinks sources={[ABUSE_LAW, TRUSTEE_NOTES, CHAPTER_7_BASICS_SOURCE, ...CHAPTER_13]} />.
          </p>
        </Section>

        <NextSteps steps={NEXT} placement="income" className="mt-16" />
      </div>
    </div>
  );
}
