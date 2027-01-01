import { Metadata } from "next";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { AuthorByline } from "@/components/shared/author-byline";
import { PageHeader } from "@/components/shared/page-header";
import { Section } from "@/components/shared/section";
import { DivorceHubTable, type DivorceHubRow } from "@/components/seo/divorce-hub-table";
import { DivorceHubFaqLink } from "@/components/seo/divorce-hub-faq-link";
import { StateJump } from "@/components/seo/state-jump";
import { FactDetail } from "@/components/seo/fact-group-section";
import { PAGE_INDEX } from "@/lib/page-index";
import { isIndexable } from "@/lib/index-policy";
import { ArticleSchema } from "@/components/seo/article-schema";
import { HubNextStep } from "@/components/seo/guide-and-compare-line";
import { buildMeta, CANONICAL_ORIGIN } from "@/lib/seo";
import { getFamilyDate } from "@/lib/content-dates";
import { CiteThisPage } from "@/components/seo/cite-this-page";
import { STATE_MAP } from "@/lib/constants/states";
import { citationFor } from "@/lib/seo/citation";
import { divorceFeeSpread, getDivorceFacts, type FeeExtreme } from "@/lib/services/divorce-court-facts-service";
import { getFacts } from "@/lib/services/official-facts-service";
import { formatFee, proseState } from "@/lib/utils/format";
import { BUTTON_OUTLINE, PAGE_WIDTH } from "@/lib/utils/styles";

export const revalidate = 604800; // 7 days

const DATE_RECORD = getFamilyDate("page:divorce-cost-by-state");
const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: "Divorce Cost by State", href: "/divorce-cost-by-state" },
];
const DESCRIPTION =
  "Divorce court filing fee, residency rule and waiting period for each state and DC, read from official pages, with a link and the day read.";

export async function generateMetadata(): Promise<Metadata> {
  return buildMeta({
    title: "Divorce Cost by State: Court Fees and Calculator",
    description: DESCRIPTION,
    path: "/divorce-cost-by-state",
  });
}

const TITLE = "Divorce cost by state: court fees and rules";
const PAGE_PATH = "/divorce-cost-by-state";

// The sentences a state without a short figure needs: the condition on its fee, or why there is none.
function feeNoteOf(stateCode: string): string | undefined {
  const fee = getDivorceFacts(stateCode).filingFee;
  return fee.status === "not-verified" ? fee.reason : fee.note;
}

export default function DivorceCostByStatePage() {
  const rows: DivorceHubRow[] = PAGE_INDEX.filter((p) => p.category.slug === "divorce")
    .sort((a, b) => a.state.name.localeCompare(b.state.name))
    .map(({ state, path }) => ({
      key: state.code,
      slug: state.slug,
      stateName: state.name,
      href: isIndexable(state.code, "divorce") ? path : `/${state.slug}`,
      filingFee: getFacts(state.code, "divorce/filing-fee"),
      feeNote: feeNoteOf(state.code),
      residency: getFacts(state.code, "divorce/residency"),
      waiting: getFacts(state.code, "divorce/waiting-period"),
    }));
  const read = (key: "residency" | "waiting") => rows.filter((row) => row[key].length > 0).length;
  const spread = divorceFeeSpread();
  const extreme = ({ stateCode, amount }: FeeExtreme) => `${formatFee(amount)} (${proseState(STATE_MAP.get(stateCode)!.name)})`;

  return (
    <div className="pb-16">
      <ArticleSchema
        headline={TITLE}
        description={DESCRIPTION}
        url={`${CANONICAL_ORIGIN}/divorce-cost-by-state`}
        dateModified={DATE_RECORD?.date ?? null}
      />
      <BreadcrumbSchema items={BREADCRUMBS} />

      <DisclaimerNote />
      <div className={PAGE_WIDTH}>
        <PageHeader
          breadcrumbs={BREADCRUMBS}
          title={TITLE}
          lead={
            <>
              A divorce costs the court&rsquo;s filing fee plus any lawyer&rsquo;s hours. The fees and rules are below;
              the <DivorceHubFaqLink />{" "}
              adds a lawyer&rsquo;s hours to the fee.
            </>
          }
          updated={DATE_RECORD}
          style="day"
          byline={<AuthorByline lastUpdated={null} />}
        />

        <Section id="by-state" heading="Filing fee, residency and waiting period">
          <StateJump className="mb-6" />
          {getFacts("US", "divorce/court-fee-waiver").map((fact) => (
            <div key={fact.id} className="mb-4">
              <FactDetail fact={fact} />
            </div>
          ))}
          <p className="mb-4 max-w-note text-sm text-slate-600">
            {spread.oneAmount} of {spread.places} places have one court filing fee for the whole state, from{" "}
            {extreme(spread.low)} to {extreme(spread.high)}. For {spread.byCounty} it is listed county by county, with amounts for
            one spouse filing up to {extreme(spread.countyHigh)}, and for {spread.none} no amount is listed. Residency rules are listed for {read("residency")} and waiting periods for{" "}
            {read("waiting")}. A filing fee entry covers only the charges its source states; service of papers and county
            fees are not included unless it names them.
          </p>
          <DivorceHubTable rows={rows} />
          <a href={`${PAGE_PATH}/data.csv`} className={`mt-6 ${BUTTON_OUTLINE}`}>
            Download this table (CSV)
          </a>
          <CiteThisPage citation={citationFor(TITLE, PAGE_PATH, DATE_RECORD?.date ?? null)} />
        </Section>

        <HubNextStep className="mt-16" />
      </div>
    </div>
  );
}
