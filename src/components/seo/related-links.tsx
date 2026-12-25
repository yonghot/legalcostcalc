"use client";

import Link from "next/link";
import { Section } from "@/components/shared/section";
import type { CategoryInfo } from "@/lib/types/category";
import type { StateInfo } from "@/lib/types/state";
import { ALL_STATES_AND_DC } from "@/lib/constants/states";
import { STANDALONE_LINK } from "@/lib/utils/styles";
import { proseState } from "@/lib/utils/format";
import { trackEvent } from "@/lib/analytics";

function handleRelatedClick(linkUrl: string) {
  trackEvent("related_click", { link_module: "inline", link_url: linkUrl });
}

interface RelatedLinksProps {
  stateInfo: StateInfo;
  categoryInfo: CategoryInfo;
  otherCategories: CategoryInfo[];
  allOtherStates: StateInfo[];
}

// Capped so a matter page keeps at most 20 template links (tests/internal-link-cap.test.ts); the rest are on the matter hub.
const INITIAL_STATES_SHOWN = 6;

export function RelatedLinks({ stateInfo, categoryInfo, otherCategories, allOtherStates }: RelatedLinksProps) {
  const displayedStates = allOtherStates.slice(0, INITIAL_STATES_SHOWN);

  return (
    <>
      {otherCategories.length > 0 && (
        <Section heading={`Other Legal Costs in ${proseState(stateInfo.name)}`}>
          <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
            {otherCategories.map((cat) => {
              const href = `/${stateInfo.slug}/${cat.slug}-cost`;
              return (
                <li key={cat.slug}>
                  <Link href={href} className={STANDALONE_LINK} onClick={() => handleRelatedClick(href)}>
                    {cat.displayName} Cost
                  </Link>
                </li>
              );
            })}
          </ul>
        </Section>
      )}

      <Section heading={`${categoryInfo.displayName} Cost ${stateInfo.code === "DC" ? "by State" : "in Other States"}`}>
        <ul className="grid gap-x-6 sm:grid-cols-2 lg:grid-cols-3">
          {displayedStates.map((state) => {
            const href = `/${state.slug}/${categoryInfo.slug}-cost`;
            return (
              <li key={state.code}>
                <Link href={href} className={STANDALONE_LINK} onClick={() => handleRelatedClick(href)}>
                  {state.name}
                </Link>
              </li>
            );
          })}
          <li>
            <Link
              href={`/category/${categoryInfo.slug}`}
              className={STANDALONE_LINK}
              onClick={() => trackEvent("related_click", { link_module: "hub", link_url: `/category/${categoryInfo.slug}` })}
            >
              View {ALL_STATES_AND_DC}
            </Link>
          </li>
        </ul>
      </Section>
    </>
  );
}
