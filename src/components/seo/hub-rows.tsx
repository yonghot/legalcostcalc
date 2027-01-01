import type { ReactNode } from "react";
import { FactDetail, lineAmount } from "@/components/seo/fact-group-section";
import type { FeeScheduleRow } from "@/components/shared/fee-schedule";
import { CATEGORIES } from "@/lib/constants/categories";
import { STATES } from "@/lib/constants/states";
import { isIndexable } from "@/lib/index-policy";
import { STATE_ROW_FACTS } from "@/lib/seo/hub-figures";
import { hasPublishedDivorceFact } from "@/lib/services/divorce-court-facts-service";
import { getFacts, type FactKey, type OfficialFact } from "@/lib/services/official-facts-service";
import { proseState } from "@/lib/utils/format";
import { STANDALONE_LINK } from "@/lib/utils/styles";

const NOT_READ = "No official figure here yet";

const ROW_FIGURE: Readonly<Record<string, string>> = {
  "first-offense-penalty": "first-offense penalty",
  "first-offense-fine": "first-offense fine",
  "offense-maximums": "longest sentences and highest fines",
  "filing-fee-chapter-7": "Chapter 7 court fee",
  "uscis-fee-n400": "naturalization (N-400) fee",
};

const anchor = (href: string, label: string) => (
  <a href={href} className={STANDALONE_LINK}>
    {label}
  </a>
);

const BELOW: Readonly<Record<string, { href: string; label: string }>> = {
  "personal-injury": { href: "#going-to-court", label: "Time limit and court fee for an injury claim" },
  "real-estate": { href: "#home-and-estate", label: "Transfer tax on a home sale" },
  "estate-planning": { href: "#home-and-estate", label: "Small estate limit" },
};

/** Figures of the hubs' tables that no other block of the state page shows; where the matter has a page of its own they stand there. */
const HUB_TABLE_FACTS: Readonly<Record<string, readonly FactKey[]>> = {
  divorce: ["divorce/waiting-period"],
  dui: ["dui/license-suspension"],
  bankruptcy: ["bankruptcy/homestead-exemption", "bankruptcy/vehicle-exemption"],
};

const labelled = (fact: OfficialFact) => (
  <span key={fact.id} className="mt-3 block">
    <span className="block text-base font-medium text-slate-900">{fact.label}</span> <FactDetail fact={fact} />
  </span>
);

/** One line per matter; the name links only where the index policy keeps the page. */
export function stateRows(stateCode: string, stateName: string): FeeScheduleRow[] {
  return [...CATEGORIES]
    .sort((a, b) => a.sortOrder - b.sortOrder)
    .map((category) => {
      const fact = (STATE_ROW_FACTS[category.slug] ?? []).flatMap((key) => getFacts(stateCode, key))[0];
      const named = fact ? ROW_FIGURE[fact.id] : undefined;
      let detail: ReactNode = fact ? (
        <>
          {(!named || fact.place) && <span className="block font-medium">{fact.label}</span>} <FactDetail fact={fact} />
        </>
      ) : undefined;
      if (category.slug === "divorce" && hasPublishedDivorceFact(stateCode)) {
        detail = anchor("#divorce-court-facts", `Court filing fee and residency rule in ${proseState(stateName)}`);
      }
      const below = BELOW[category.slug];
      if (below && getFacts(stateCode, BELOW_FACT[category.slug]!).length > 0) detail = anchor(below.href, below.label);
      const href = isIndexable(stateCode, category.slug) ? `/${STATE_SLUG.get(stateCode)}/${category.slug}-cost` : undefined;
      const more = href ? [] : (HUB_TABLE_FACTS[category.slug] ?? []).flatMap((key) => getFacts(stateCode, key));
      if (more.length > 0) {
        detail = (
          <>
            {detail} {more.map(labelled)}
          </>
        );
      }
      // The row stays as the target of the tables' /state#matter links.
      return {
        id: category.slug,
        name: named ? `${category.displayName}: ${named}` : category.displayName,
        href,
        amount: fact ? lineAmount(fact) : null,
        detail: detail ?? (href ? undefined : NOT_READ),
      };
    });
}

const BELOW_FACT: Readonly<Record<string, FactKey>> = {
  "personal-injury": "personal-injury/time-limit",
  "real-estate": "real-estate/transfer-tax",
  "estate-planning": "estate-planning/small-estate-limit",
};

const STATE_SLUG = new Map(STATES.map((state) => [state.code, state.slug]));
