import { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/shared/page-header";
import { Section } from "@/components/shared/section";
import { DisclaimerNote } from "@/components/shared/disclaimer";
import { EmbedSnippet } from "@/components/embed/embed-snippet";
import { CATEGORIES } from "@/lib/constants/categories";
import { DEFAULT_STATE_SLUG } from "@/lib/constants/costs";
import { STATE_BY_SLUG } from "@/lib/constants/states";
import { PAGE_WIDTH, TEXT_LINK } from "@/lib/utils/styles";
import { buildMeta } from "@/lib/seo";
import { getFamilyDate } from "@/lib/content-dates";
import { UpdatedBadge } from "@/components/shared/updated-badge";
import { WebPageSchema } from "@/components/seo/web-page-schema";

const DESCRIPTION =
  "Add the free LegalCostCalc calculator to your website with one iframe snippet: hours times the state's average lawyer rate, plus the filing fee.";
const DATE_RECORD = getFamilyDate("page:embed");

export const metadata: Metadata = buildMeta({
  title: "Embed the Legal Cost Calculator",
  description: DESCRIPTION,
  path: "/embed",
  skipFit: true,
});

export default function EmbedIndexPage() {
  const defaultCategory = CATEGORIES[0];
  const defaultState = STATE_BY_SLUG.get(DEFAULT_STATE_SLUG);
  const embedPath = `/embed/${DEFAULT_STATE_SLUG}/${defaultCategory.slug}-cost`;
  const canonicalPath = `/${DEFAULT_STATE_SLUG}/${defaultCategory.slug}-cost`;

  return (
    <div>
      <WebPageSchema
        name="Embed the Legal Cost Calculator"
        description={DESCRIPTION}
        path="/embed"
        dateModified={DATE_RECORD?.date}
      />
      <DisclaimerNote />

      <div className={`${PAGE_WIDTH} pb-16`}>
        <PageHeader
          breadcrumbs={[
            { name: "Home", href: "/" },
            { name: "Embed", href: "/embed" },
          ]}
          title="Embed the Legal Cost Calculator"
          lead="The calculator multiplies the visitor's hours by the state's average lawyer rate and adds the filing fee where it is one amount. For personal injury it works out what is left of a settlement."
        />
        <UpdatedBadge record={DATE_RECORD} style="day" className="mt-3" />

        <div className="max-w-3xl">
          <div className="mt-8">
            <EmbedSnippet
              embedPath={embedPath}
              canonicalPath={canonicalPath}
              label={`${defaultState?.name ?? ""} ${defaultCategory.displayName} Cost Calculator`.trim()}
            />
          </div>

          <Section heading="How it works">
            <ul className="max-w-read space-y-3 text-base text-slate-700">
              <li>
                Copy the snippet above into your page.
              </li>
              <li>
                The <code>&lt;iframe&gt;</code> loads the calculator in minimal chrome (no nav, no footer, no ads).
              </li>
              <li>
                The <code>&lt;a&gt;</code> attribution link lives in <em>your</em> page HTML, outside the iframe, so your
                readers can see and follow it to the original page.
              </li>
              <li>
                Swap the state and category in the URL to embed any of our {CATEGORIES.length} categories across all 50
                states and DC (e.g. <code className="[overflow-wrap:anywhere]">/embed/texas/dui-cost</code>).
              </li>
            </ul>
            <p className="mt-4 max-w-read text-base text-slate-700">
              Prefer to link instead? Just point your readers at the full{" "}
              <Link href={canonicalPath} className={TEXT_LINK}>
                cost calculator page
              </Link>
              .
            </p>
          </Section>
        </div>
      </div>
    </div>
  );
}
