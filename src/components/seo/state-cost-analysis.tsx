import type { ReactNode } from "react";
import Link from "next/link";
import { ChevronDown } from "lucide-react";
import {
  assumptionItems,
  bandSentence,
  buildStateCostContext,
  calculationBlocks,
  calibrationSentence,
  categoryMixSentence,
  clusterSentence,
  consistencySentence,
  datasetSentences,
  escalationSentence,
  extraCalculations,
  hourlyPositionSentence,
  hoursRankSentence,
  hoursSentence,
  movementSentences,
  neighborSentence,
  ordinal,
  overlapSentence,
  premiumSentence,
  rankSentence,
  rateGroupSentences,
  sensitivitySentence,
  stateShapeSentences,
  tierAnalysisSentences,
  tierNeighborSentences,
  tempoSentence,
  tierClusterSentence,
  trajectorySentence,
} from "@/lib/seo/state-context";
import { PHONE_CELL } from "@/components/seo/answer-block";
import { MethodNote } from "@/components/seo/method-note";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { CASE_WORDS, tierKey } from "@/lib/constants/case-words";
import { hoursNote } from "@/lib/constants/matter-basis";
import { titleInSentence } from "@/lib/case-caption";
import { FOCUS_RING, STANDALONE_LINK, TEXT_LINK } from "@/lib/utils/styles";
import { CASE_EXPENSE_NOTE, vsMidpointLabel } from "@/lib/seo/hub-figures";
import { CLOSING_FEE_NOTE, DC_COUNTED } from "@/lib/seo/statistics";
import { aOrAn, formatCurrency, labelSources, proseState, proseStates } from "@/lib/utils/format";
import { costFamilyKey, dateLabel, getFamilyDate } from "@/lib/content-dates";
import type { LegalCostData } from "@/lib/types/cost";

// No fixed paragraph: every sentence shape is chosen from this state's own figures, so sibling pages differ in structure. Descriptive only, never advice.

interface Props {
  stateCode: string;
  stateName: string;
  categorySlug: string;
  /** Human label for the matter, e.g. "divorce" — used inside prose. */
  matterLabel: string;
  /** The moderate-complexity row for this pair (the page's headline figures). */
  moderate: LegalCostData | undefined;
  simple: LegalCostData | undefined;
  complex: LegalCostData | undefined;
}

const ALL_LAWYER_TIME = "Hours if all lawyer time";

function Paragraphs({ sentences }: { sentences: (string | null | false)[] }) {
  const kept = sentences.filter((s): s is string => Boolean(s));
  if (kept.length === 0) return null;
  return (
    <div className="mt-3 max-w-read space-y-3">
      {kept.map((sentence) => (
        <p key={sentence} className="text-base text-slate-700">
          {proseStates(sentence)}
        </p>
      ))}
    </div>
  );
}

export const rankHeading = (stateName: string): string =>
  `How ${proseState(stateName)} ranks against ${stateName === "District of Columbia" ? "the" : "other"} states`;

function Fold({ heading, children }: { heading: string; children: ReactNode }) {
  return (
    <details className="group mt-8">
      <summary className={`flex min-h-11 cursor-pointer items-center gap-2 rounded-md text-teal-700 hover:text-teal-800 ${FOCUS_RING}`}>
        <h3 className="text-xl font-semibold text-slate-900">{heading}</h3>
        <ChevronDown className="size-5 shrink-0 transition-transform group-open:rotate-180" aria-hidden="true" />
      </summary>
      {children}
    </details>
  );
}

export function StateCostAnalysis({
  stateCode,
  stateName,
  categorySlug,
  matterLabel,
  moderate,
  simple,
  complex,
}: Props) {
  if (!moderate) return null;

  const ctx = buildStateCostContext(stateCode, categorySlug);
  if (!ctx) return null;

  const tierModerate = ctx.tiers.moderate!;

  const usd = (value: number) => formatCurrency(Math.round(value));
  const words = CASE_WORDS[categorySlug]!;
  const medianOf = (key: keyof typeof words) =>
    `${ctx.basis.median.charAt(0).toUpperCase()}${ctx.basis.median.slice(1)}, ${titleInSentence(words[key].title)}`;

  const sources = Array.from(new Set([simple, moderate, complex].flatMap((row) => row?.sources ?? [])));
  const rateGroup = rateGroupSentences(ctx, matterLabel).filter(Boolean);
  const hourly = tierModerate.hourlyMedian ? { rate: tierModerate.hourlyMedian, hours: tierModerate.hours } : null;

  const dateRecord = getFamilyDate(costFamilyKey(categorySlug));

  return (
    <>
    <section className="mt-16 scroll-mt-20" id="how-built" aria-labelledby="how-built-heading">
        <h2 id="how-built-heading" className="text-2xl font-bold text-slate-900">
          How these figures are built
        </h2>
        <MethodNote scope={proseState(stateName)} className="mt-3 max-w-read text-base text-slate-700" />
        <Paragraphs sentences={datasetSentences(ctx)} />
    </section>

    <section className="mt-16 scroll-mt-20" id="figures" aria-labelledby="cost-analysis-heading">
        <h2 id="cost-analysis-heading" className="text-2xl font-bold text-slate-900">
          {rankHeading(stateName)}
        </h2>
        <Paragraphs
          sentences={[
            `For ${aOrAn(matterLabel)} ${matterLabel}, ${tierKey(categorySlug)}`,
            rankSentence(ctx, matterLabel),
            neighborSentence(ctx, matterLabel),
            clusterSentence(ctx),
            hourlyPositionSentence(ctx, matterLabel),
            DC_COUNTED,
          ]}
        />

        {ctx.peerWindow.length > 1 && (
          <FeeSchedule
            showCaption
            caption={`${words.moderate.title}: ${ctx.basis.median}s either side of ${proseState(stateName)}`}
            nameLabel="Rank and state"
            amountLabel="Median"
            columns={[`Against ${stateName}`]}
            rows={ctx.peerWindow.map((row) => {
              const delta = row.median - tierModerate.median;
              return {
                name: `${row.rank}. ${row.name}`,
                amount: usd(row.median),
                chosen: row.isSelf,
                figures: [row.isSelf ? "—" : delta === 0 ? "level" : `${delta > 0 ? "+" : "−"}${usd(Math.abs(delta))}`],
              };
            })}
            className="mt-4 max-w-read"
          />
        )}

        <Paragraphs
          sentences={[sensitivitySentence(ctx), ...movementSentences(ctx, matterLabel)]}
        />

        <h3 className="mt-8 text-xl font-semibold text-slate-900">
          {hourly ? "Hours, range and timeline" : "Range and timeline"}
        </h3>
        <Paragraphs
          sentences={[
            hourly && hoursNote(categorySlug),
            hoursSentence(ctx),
            escalationSentence(ctx, matterLabel),
            bandSentence(ctx),
            tempoSentence(ctx, matterLabel),
            hoursRankSentence(ctx),
            calibrationSentence(ctx),
          ]}
        />

        <FeeSchedule
          showCaption
          caption={`${stateName} by measure`}
          nameLabel="Measure"
          amountLabel={stateName}
          columns={["Rank"]}
          rows={[
            { label: medianOf("moderate"), value: usd(tierModerate.median), rank: ctx.rank },
            ...(hourly
              ? [
                  { label: "Hourly median", value: usd(hourly.rate), rank: ctx.hourlyRank },
                  { label: ALL_LAWYER_TIME, value: String(hourly.hours ?? "—"), rank: ctx.hoursRank },
                ]
              : []),
            {
              label: medianOf("simple"),
              value: ctx.tiers.simple ? usd(ctx.tiers.simple.median) : "—",
              rank: ctx.tiers.simple?.rank ?? null,
            },
            {
              label: medianOf("complex"),
              value: ctx.tiers.complex ? usd(ctx.tiers.complex.median) : "—",
              rank: ctx.tiers.complex?.rank ?? null,
            },
          ].map((row) => ({
            name: row.label,
            amount: row.value,
            figures: [row.rank === null ? "—" : ordinal(row.rank)],
          }))}
          className="mt-4 max-w-read"
        />

        {rateGroup.length > 0 && (
          <>
            <h3 className="mt-8 text-xl font-semibold text-slate-900">
              The rate table
            </h3>
            <Paragraphs sentences={rateGroup} />
          </>
        )}

        {ctx.rateWindow.length > 1 && (
          <FeeSchedule
            showCaption
            caption={`Median hourly rates either side of ${proseState(stateName)}`}
            rows={ctx.rateWindow.map((row) => ({ name: `${row.rank}. ${row.name}`, amount: usd(row.rate), chosen: row.isSelf }))}
            className="mt-4 max-w-read"
          />
        )}

        <Fold heading="Tier by tier">
        <Paragraphs
          sentences={[
            trajectorySentence(ctx),
            ...tierNeighborSentences(ctx),
            overlapSentence(ctx),
          ]}
        />

        <FeeSchedule
          showCaption
          caption={`${stateName} ${ctx.basis.nouns} by case, against the table midpoint for each`}
          nameLabel="Case"
          amountLabel={stateName}
          columns={["Rank", "Table midpoint", ...(hourly ? [ALL_LAWYER_TIME] : [])]}
          rows={(["simple", "moderate", "complex"] as const).flatMap((key) => {
            const tier = ctx.tiers[key];
            if (!tier) return [];
            return [
              {
                name: words[key].title,
                amount: usd(tier.median),
                figures: [
                  tier.rank === null ? "—" : ordinal(tier.rank),
                  usd(tier.peerMedian),
                  ...(hourly ? [String(tier.hours ?? "—")] : []),
                ],
              },
            ];
          })}
          className="mt-4 max-w-read"
        />

        <h4 className="mt-6 text-base font-semibold text-slate-900">
          {`Simple tier: ${titleInSentence(words.simple.title)}`}
        </h4>
        <Paragraphs
          sentences={[
            ...tierAnalysisSentences(ctx, matterLabel, "simple"),
            tierClusterSentence(ctx, "simple"),
          ]}
        />

        <h4 className="mt-6 text-base font-semibold text-slate-900">
          {`Complex tier: ${titleInSentence(words.complex.title)}`}
        </h4>
        <Paragraphs
          sentences={[
            ...tierAnalysisSentences(ctx, matterLabel, "complex"),
            tierClusterSentence(ctx, "complex"),
          ]}
        />

        <div className="mt-4 grid max-w-3xl gap-6 sm:grid-cols-2">
          {(["simple", "complex"] as const).map((key) => {
            const tier = ctx.tiers[key];
            if (!tier || tier.window.length < 2) return null;
            return (
              <FeeSchedule
                key={key}
                showCaption
                caption={`${words[key].title}, by ${ctx.basis.median}`}
                rows={tier.window.map((row) => ({ name: `${row.rank}. ${row.name}`, amount: usd(row.median), chosen: row.isSelf }))}
              />
            );
          })}
        </div>
        </Fold>

        <h3 className="mt-8 text-xl font-semibold text-slate-900">
          Against {proseState(stateName)}&apos;s other matters
        </h3>
        <Paragraphs
          sentences={[
            categoryMixSentence(ctx, matterLabel),
            consistencySentence(ctx, matterLabel),
            premiumSentence(ctx),
            ...stateShapeSentences(ctx, matterLabel),
          ]}
        />

        {ctx.categoryTable.length > 1 && (
          <div className="mt-4 max-w-3xl overflow-x-auto">
            <table role="table" className="w-full border-collapse text-sm max-sm:block">
              <caption className="pb-2 text-left text-sm text-slate-600 max-sm:block">
                {stateName} by matter type
              </caption>
              <thead role="rowgroup" className="max-sm:sr-only">
                <tr role="row" className="text-left text-slate-600">
                  <th scope="col" role="columnheader" className="py-2 pr-4 font-normal">
                    Matter
                  </th>
                  <th scope="col" role="columnheader" className="py-2 pr-4 text-right font-normal">
                    Simple
                  </th>
                  <th scope="col" role="columnheader" className="py-2 pr-4 text-right font-normal">
                    Moderate
                  </th>
                  <th scope="col" role="columnheader" className="py-2 pr-4 text-right font-normal">
                    Complex
                  </th>
                  <th scope="col" role="columnheader" className="py-2 pr-4 text-right font-normal">
                    Hours
                  </th>
                  <th scope="col" role="columnheader" className="py-2 pr-4 text-right font-normal">
                    Rank
                  </th>
                  <th scope="col" role="columnheader" className="py-2 pr-4 text-right font-normal">
                    vs mid
                  </th>
                  <th scope="col" role="columnheader" className="py-2 font-normal">
                    Above
                  </th>
                </tr>
              </thead>
              <tbody role="rowgroup" className="max-sm:block">
                {ctx.categoryTable.map((row) => (
                  <tr
                    key={row.name}
                    role="row"
                    className="text-slate-700 max-sm:grid max-sm:grid-cols-3 max-sm:gap-x-3 max-sm:gap-y-1.5 max-sm:py-3"
                  >
                    <td role="cell" className="py-2 pr-4 max-sm:col-span-3 max-sm:p-0 max-sm:font-semibold">
                      {`${row.name}${row.tag}`}
                    </td>
                    <td role="cell" data-label="Simple" className={`py-2 pr-4 tabular-nums sm:text-right ${PHONE_CELL}`}>
                      {row.simpleMedian === null ? "—" : usd(row.simpleMedian)}
                    </td>
                    <td role="cell" data-label="Moderate" className={`py-2 pr-4 tabular-nums sm:text-right ${PHONE_CELL}`}>{usd(row.median)}</td>
                    <td role="cell" data-label="Complex" className={`py-2 pr-4 tabular-nums sm:text-right ${PHONE_CELL}`}>
                      {row.complexMedian === null ? "—" : usd(row.complexMedian)}
                    </td>
                    <td role="cell" data-label="Hours" className={`py-2 pr-4 tabular-nums sm:text-right ${PHONE_CELL}`}>{row.hours ?? "—"}</td>
                    <td role="cell" data-label="Rank" className={`py-2 pr-4 tabular-nums sm:text-right ${PHONE_CELL}`}>
                      {row.rank === null ? "—" : `${ordinal(row.rank)} of ${row.rankedOutOf}`}
                    </td>
                    <td role="cell" data-label="vs mid" className={`py-2 pr-4 tabular-nums sm:text-right ${PHONE_CELL}`}>
                      {row.vsMidpointPercent === null ? "—" : vsMidpointLabel(row.vsMidpointPercent)}
                    </td>
                    <td role="cell" data-label="Above" className={`py-2 max-sm:col-span-3 ${PHONE_CELL}`}>
                      {row.above ?? "—"}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
            <p className="mt-2 max-w-note text-sm text-slate-600">
              Hours are what the moderate figure would be if all of it were lawyer time. {CASE_EXPENSE_NOTE} {CLOSING_FEE_NOTE}
            </p>
          </div>
        )}

        <Fold heading="Worked calculations">
        <div className="mt-3 space-y-4">
          {[...calculationBlocks(ctx, matterLabel), ...extraCalculations(ctx, matterLabel)].map((block) => (
            <p key={block.lead} className="max-w-read text-base text-slate-700">
              <span>{block.lead}</span> {proseStates(block.body)}
            </p>
          ))}
        </div>
        </Fold>

        <h3 className="mt-8 text-xl font-semibold text-slate-900">
          Where these figures break
        </h3>
        <ul className="mt-3 max-w-read space-y-3 text-base text-slate-700">
          {assumptionItems(ctx, matterLabel).map((item) => (
            <li key={item}>{proseStates(item)}</li>
          ))}
        </ul>

        <h3 className="mt-8 text-xl font-semibold text-slate-900">
          Sources
        </h3>
        {sources.length > 0 && (
          <p className="mt-3 max-w-note text-sm text-slate-600">
            Sources consulted (general references for this category, not matched to individual figures):
          </p>
        )}
        {sources.length > 0 ? (
          <ul className="mt-1 text-sm">
            {labelSources(sources).map(({ url, label }) => (
              <li key={url}>
                <a
                  href={url}
                  target="_blank"
                  rel="noopener noreferrer"
                  className={STANDALONE_LINK}
                >
                  {label}
                </a>
              </li>
            ))}
          </ul>
        ) : (
          <p className="mt-3 text-sm text-slate-600">
            No sources are listed for this estimate; treat the figures as an
            unverified estimate until some are added.
          </p>
        )}
        <p className="mt-3 max-w-note text-sm text-slate-600">
          {dateRecord && <>{dateLabel(dateRecord)}. </>}Court and agency
          filing fees change on their own schedules; billing models are covered in the{" "}
          <Link href="/how-legal-fees-work" className={TEXT_LINK}>
            legal fees guide
          </Link>
          .
        </p>
    </section>
    </>
  );
}

export type { Props as StateCostAnalysisProps };
