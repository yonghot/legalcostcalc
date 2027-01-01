import type { Metadata } from "next";
import { NextSteps } from "@/components/calculator/next-steps";
import { SmallEstateForm } from "@/components/calculator/small-estate-form";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { CiteThisPage } from "@/components/seo/cite-this-page";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { SmallEstateTable } from "@/components/seo/small-estate-table";
import { SoftwareApplicationSchema } from "@/components/seo/software-application-schema";
import { StateJump } from "@/components/seo/state-jump";
import { AuthorByline } from "@/components/shared/author-byline";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { PageHeader } from "@/components/shared/page-header";
import { Section } from "@/components/shared/section";
import { money } from "@/lib/calculator-answer";
import { STATE_MAP } from "@/lib/constants/states";
import { familyYear, formatDate, getFamilyDate, latestContentYear } from "@/lib/content-dates";
import type { NextStep } from "@/lib/next-steps";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { citationFor } from "@/lib/seo/citation";
import { SMALL_ESTATES_READ_ON, smallEstateChoices, smallEstateSpread } from "@/lib/services/small-estate-service";
import type { SmallEstateRule } from "@/lib/types/small-estate";
import { joinList, proseState } from "@/lib/utils/format";
import { BUTTON_OUTLINE, PAGE_WIDTH } from "@/lib/utils/styles";

export const revalidate = 604800; // 7 days

const PAGE_PATH = "/small-estate-affidavit";
const DATE_KEY = "page:small-estate-affidavit";
const DATE_RECORD = getFamilyDate(DATE_KEY);
const TITLE = "Small estate affidavit by state";
const DESCRIPTION =
  "The small estate limit, the wait after the death and the official form in each state, and a check of whether an estate is under the limit.";
const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: TITLE, href: PAGE_PATH },
];

const COURT_GUIDES = [
  { citation: "Colorado courts, guide JDF 998", url: "https://www.coloradojudicial.gov/sites/default/files/2026-03/JDF998.pdf" },
  {
    citation: "Nebraska courts, personal property without probate",
    url: "https://nebraskajudicial.gov/self-help/estates/affidavit-transfer-personal-property-without-probate",
  },
  { citation: "California courts, small estate affidavit", url: "https://selfhelp.courts.ca.gov/small-estate-transfer-personal-property" },
];

const NEXT: NextStep[] = [
  {
    id: "category_hub",
    href: "/category/estate-planning",
    title: "What probate costs in each state",
    hint: "Court fees and death taxes, from official pages.",
  },
  {
    id: "calculator",
    href: "/",
    title: "Work out a lawyer's cost",
    hint: "Hours times your state's average rate, or a flat fee.",
  },
];

const SOURCE_LINE = "mt-3 max-w-note text-sm text-slate-600";
const PROSE = "max-w-read space-y-4 text-base text-slate-700";
const TERM = "font-semibold text-slate-900";

const nameOf = (rule: SmallEstateRule) => proseState(STATE_MAP.get(rule.state)!.name);

export const metadata: Metadata = buildMeta({
  title: `Small Estate Affidavit by State (${familyYear(DATE_KEY) ?? latestContentYear()}): Limits and Forms`,
  description: DESCRIPTION,
  path: PAGE_PATH,
  skipFit: true,
});

export default function SmallEstateAffidavitPage() {
  const { lowest, highest, unlimited, usualWait, longestWait, noWait, kinds, unconfirmed, house, lowerBefore } = smallEstateSpread();
  const read = formatDate(SMALL_ESTATES_READ_ON, "day");

  return (
    <div className="pb-16">
      <DisclaimerNote />
      <SoftwareApplicationSchema
        name="Small estate check"
        description={DESCRIPTION}
        url={`${CANONICAL_ORIGIN}${PAGE_PATH}`}
        dateModified={DATE_RECORD?.date ?? null}
      />
      <BreadcrumbSchema items={BREADCRUMBS} />

      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title={TITLE}
          lead={`When an estate is small enough, the people who inherit can skip full probate and use a short sworn form. The limit runs from ${money(lowest.limit!)} in ${nameOf(lowest)} to ${money(highest.limit!)} in ${nameOf(highest)}; ${joinList(unlimited)} set none. The usual wait is ${usualWait.days} days after the death; ${noWait.length} states let the form go in right away, and ${joinList(longestWait.names)} ask for ${longestWait.days} days.`}
          updated={DATE_RECORD}
          style="day"
          byline={<AuthorByline lastUpdated={null} />}
        />

        <div className="mt-6">
          <SmallEstateForm rules={smallEstateChoices()} />
        </div>

        <Section id="by-state" heading="Limit, wait and form in each state">
          <StateJump className="mb-4" />
          <div className={PROSE}>
            <p>
              {`In ${kinds.holder} places the form goes straight to the bank or whoever else holds the property. In ${kinds.filed} it is filed with a court or a clerk, and in ${kinds.court} a judge or clerk decides a short case. States count different things, so the same estate can be over the limit in one and under it in another. Liens, which many of them take off the value, are debts tied to the property, such as a car loan.`}
            </p>
            <p>{`The table has the latest limits. For an earlier death a lower one can apply, as in ${joinList(lowerBefore)}; the check above goes by the date.`}</p>
            <p>{`For ${joinList(unconfirmed)} no official page with the limit would open, so their lines give none.`}</p>
          </div>
          <div className="mt-4">
            <SmallEstateTable caption="Small estate limit, wait, house and will rules, fee and official form by state" />
          </div>
          <p className={SOURCE_LINE}>{`Read ${read}. Each line opens to what counts, the conditions and the sources.`}</p>
          <a href={`${PAGE_PATH}/data.csv`} className={`mt-6 ${BUTTON_OUTLINE}`}>
            Download this table (CSV)
          </a>
          <CiteThisPage citation={citationFor(TITLE, PAGE_PATH, DATE_RECORD?.date ?? null)} />
        </Section>

        <Section id="house" heading="If there is a house or land">
          <div className={PROSE}>
            <p>{`A house can go this way in ${joinList(house.passes)}, in some of them only on conditions that the line above lists.`}</p>
            <p>{`In ${joinList(house.barred)}, owning one closes the route for the bank account and belongings too. In ${joinList(house.ownedAlone)}, one that passes straight to a co-owner does not. The rules we read for ${joinList(house.notSaid)} do not say how they treat one.`}</p>
            <p>
              In most other states the house needs its own route, sometimes a second short form, and the rest of the estate can still
              use this one.
            </p>
          </div>
        </Section>

        <Section id="how-it-works" heading="How a small estate affidavit is used">
          <div className={PROSE}>
            <dl className="space-y-4">
              <div>
                <dt className={TERM}>The form</dt>
                <dd className="mt-1">
                  The table links the official one where a state has it. Many banks have their own: California&apos;s courts tell
                  people to ask the bank for it first.
                </dd>
              </div>
              <div>
                <dt className={TERM}>What goes with it</dt>
                <dd className="mt-1">
                  A copy of the death certificate; some holders want a certified one. California&apos;s courts also list something
                  that shows the person owned the property, such as a bank statement or a stock certificate, and the signer&apos;s own
                  ID.
                </dd>
              </div>
              <div>
                <dt className={TERM}>Who signs</dt>
                <dd className="mt-1">
                  In California and Nebraska, everyone else who inherits a share of the property signs too. Colorado and Nebraska
                  have it signed before a notary. California&apos;s law does not ask for one, but many institutions there do.
                </dd>
              </div>
              <div>
                <dt className={TERM}>How many</dt>
                <dd className="mt-1">
                  In Nebraska each bank or other holder gets its own, signed and notarized separately, and none goes to the court.
                </dd>
              </div>
              <div>
                <dt className={TERM}>A car</dt>
                <dd className="mt-1">
                  Colorado&apos;s motor vehicle office turns the court&apos;s form down and takes only its own. Nebraska sends people
                  to the motor vehicle office as well.
                </dd>
              </div>
              <div>
                <dt className={TERM}>If the bank says no</dt>
                <dd className="mt-1">
                  In Colorado a holder that refuses without reasonable cause owes the costs of getting the property, lawyer&apos;s
                  fees included, and one that pays is released as if it had paid an executor. A bank in California may ask for
                  &ldquo;letters&rdquo;, the papers of full probate; the courts there point it to Probate Code sections 13100 to
                  13106.
                </dd>
              </div>
            </dl>
          </div>
        </Section>

        <Section id="who-signs" heading="What the person who signs takes on">
          <div className={PROSE}>
            <dl className="space-y-4">
              <div>
                <dt className={TERM}>Sharing it out</dt>
                <dd className="mt-1">
                  A person who collects for several people is responsible for handing each one their share, Colorado&apos;s guide says.
                </dd>
              </div>
              <div>
                <dt className={TERM}>Debts</dt>
                <dd className="mt-1">
                  In Nebraska the people the person owed can still ask for payment from whoever received property, up to what it was
                  worth. That ends three years after the death or one year after the property was handed out, whichever is later.
                </dd>
              </div>
              <div>
                <dt className={TERM}>A stronger claim</dt>
                <dd className="mt-1">
                  In Colorado the person who received property answers to an executor appointed later and to anyone with a better
                  right to it.
                </dd>
              </div>
            </dl>
          </div>
          <p className={SOURCE_LINE}>
            {`Read ${read}: `}
            <FactSourceLinks sources={COURT_GUIDES} />. California&apos;s page still gave the limit from before April 1, 2025.
          </p>
        </Section>

        <NextSteps steps={NEXT} placement="estate" className="mt-16" />
      </div>
    </div>
  );
}
