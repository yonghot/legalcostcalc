/**
 * Schema.org WebSite + publisher Organization graph for the home page.
 *
 * The Organization node is the publisher (src/lib/constants/publisher.ts),
 * never a self-referencing node named after the site, and it states no
 * founding date, team, or review. `dateModified` comes from the home page's
 * content-dates record, never a render-time stamp.
 *
 * Content is serialised with safeJsonLd() (escapes '<', '>' and '&'); every
 * field is an internal constant, none is user or request derived.
 */

import { publisherNode, safeJsonLd } from "@/lib/utils/json-ld";
import { CANONICAL_ORIGIN } from "@/lib/seo";
import { getFamilyDate } from "@/lib/content-dates";
import { PUBLISHER } from "@/lib/constants/publisher";

export function OrganizationSchema() {
  const homeDate = getFamilyDate("page:home")?.date;
  const schema = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebSite",
        name: "LegalCostCalc",
        url: CANONICAL_ORIGIN,
        description:
          "Official court and government figures for all 50 US states and DC, with a calculator for the lawyer's hours at the state's average rate.",
        ...(homeDate ? { dateModified: homeDate } : {}),
        publisher: publisherNode(),
      },
      {
        ...publisherNode(),
        email: PUBLISHER.email,
      },
    ],
  };

  return (
    <script
      type="application/ld+json"
      dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }}
    />
  );
}
