import { Fragment, type ReactNode } from "react";
import { FactDetail, lineAmount } from "@/components/seo/fact-group-section";
import type { FeeScheduleRow } from "@/components/shared/fee-schedule";
import { CATEGORIES } from "@/lib/constants/categories";
import { MATTER_TABLE_FACTS } from "@/lib/constants/fact-groups";
import { STATES } from "@/lib/constants/states";
import { isIndexable } from "@/lib/index-policy";
import { STATE_ROW_FACTS, TABLE_LABELS } from "@/lib/seo/hub-figures";
import { filingFeeSentences, hasPublishedDivorceFact } from "@/lib/services/divorce-court-facts-service";
import { getFacts, type FactKey } from "@/lib/services/official-facts-service";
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

/** One line per state with the matter's official figures; empty for a matter with federal figures only. */
export function categoryRows(categorySlug: string): FeeScheduleRow[] {
  const keys = MATTER_TABLE_FACTS[categorySlug] ?? [];
  if (keys.length === 0) return [];
  return [...STATES]
    .sort((a, b) => a.name.localeCompare(b.name))
    .map((state) => {
      const found = keys.map((key) => ({ key, facts: getFacts(state.code, key) }));
      const first = found[0]!.facts[0];
      const details = found.flatMap(({ key, facts }, index) => {
        if (facts.length === 0 && key === "divorce/filing-fee") {
          return [<span key={key} className="block">{filingFeeSentences(state.code).join(" ")}</span>];
        }
        if (facts.length === 0) {
          return index === 0 ? [] : [<span key={key} className="block">{`${TABLE_LABELS[key]}: ${NOT_READ.toLowerCase()}`}</span>];
        }
        return facts.map((fact) => (
          <span key={`${key}-${fact.place ?? fact.id}`} className="block">
            <span className="block font-medium">{fact.place ? `${TABLE_LABELS[key]}, ${fact.place}` : TABLE_LABELS[key]}</span>{" "}
            <FactDetail fact={fact} />
          </span>
        ));
      });
      if (categorySlug === "personal-injury") {
        for (const fact of getFacts(state.code, "fees/contingency-limit")) {
          details.push(
            <span key={`fees/contingency-limit-${fact.id}`} className="block">
              <span className="block font-medium">Limit on the lawyer&apos;s share</span> <FactDetail fact={fact} />
            </span>,
          );
        }
      }
      return {
        id: state.slug,
        name: state.name,
        href: isIndexable(state.code, categorySlug) ? `/${state.slug}/${categorySlug}-cost` : `/${state.slug}#${categorySlug}`,
        amount: first ? lineAmount(first) : categorySlug === "divorce" ? null : NOT_READ,
        detail: details.length > 0 ? details.map((line) => <Fragment key={line.key}>{line} </Fragment>) : undefined,
      };
    });
}
