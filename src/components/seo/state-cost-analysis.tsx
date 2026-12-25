import Link from "next/link";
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
import { TIER_NAMES } from "@/lib/constants/case-words";
import { STANDALONE_LINK, TEXT_LINK } from "@/lib/utils/styles";
import { CASE_EXPENSE_NOTE, vsMidpointLabel } from "@/lib/seo/hub-figures";
import { CLOSING_FEE_NOTE, DC_COUNTED } from "@/lib/seo/statistics";
import { formatCurrency, labelSources, proseState, proseStates } from "@/lib/utils/format";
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

function Paragraphs({ sentences }: { sentences: (string | null)[] }) {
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

  const sources = Array.from(new Set([simple, moderate, complex].flatMap((row) => row?.sources ?? [])));
  const rateGroup = rateGroupSentences(ctx, matterLabel).filter(Boolean);
  const hourly = tierModerate.hourlyMedian ? { rate: tierModerate.hourlyMedian, hours: tierModerate.hours } : null;

  const dateRecord = getFamilyDate(costFamilyKey(categorySlug));

  return (
    <section className="mt-16 scroll-mt-20" id="figures" aria-labelledby="cost-analysis-heading">
        <h2 id="cost-analysis-heading" className="text-2xl font-bold text-slate-900">
          Reading the {stateName} {matterLabel} figures
        </h2>

        <h3 className="mt-6 text-xl font-semibold text-slate-900">
          {stateName}: how these figures are built
        </h3>
        <MethodNote scope={proseState(stateName)} className="mt-3 max-w-read text-base text-slate-700" />
        <Paragraphs sentences={datasetSentences(ctx)} />

        <h3 className="mt-8 text-xl font-semibold text-slate-900">
          {stateName} against the table
        </h3>
        <Paragraphs
          sentences={[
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
            caption={`Moderate-tier ${ctx.basis.median}s either side of ${proseState(stateName)}`}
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
          {hourly ? "Implied workload" : "Range and timeline"}
        </h3>
        <Paragraphs
          sentences={[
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
            { label: `Moderate ${ctx.basis.median}`, value: usd(tierModerate.median), rank: ctx.rank },
            ...(hourly
              ? [
                  { label: "Hourly median", value: usd(hourly.rate), rank: ctx.hourlyRank },
                  { label: "Implied hours", value: String(hourly.hours ?? "—"), rank: ctx.hoursRank },
                ]
              : []),
            {
              label: `Simple ${ctx.basis.median}`,
              value: ctx.tiers.simple ? usd(ctx.tiers.simple.median) : "—",
              rank: ctx.tiers.simple?.rank ?? null,
            },
            {
              label: `Complex ${ctx.basis.median}`,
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

        <h3 className="mt-8 text-xl font-semibold text-slate-900">
          Tier by tier
        </h3>
        <Paragraphs
          sentences={[
            trajectorySentence(ctx),
            ...tierNeighborSentences(ctx),
            overlapSentence(ctx),
          ]}
        />

        <FeeSchedule
          showCaption
          caption={`${stateName} ${ctx.basis.nouns} by tier, against each tier's midpoint`}
          nameLabel="Tier"
          amountLabel={stateName}
          columns={["Rank", "Tier midpoint", ...(hourly ? ["Implied hours"] : [])]}
          rows={(["simple", "moderate", "complex"] as const).flatMap((key) => {
            const tier = ctx.tiers[key];
            if (!tier) return [];
            return [
              {
                name: TIER_NAMES[key],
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
          Simple tier
        </h4>
        <Paragraphs
          sentences={[
            ...tierAnalysisSentences(ctx, matterLabel, "simple"),
            tierClusterSentence(ctx, "simple"),
          ]}
        />

        <h4 className="mt-6 text-base font-semibold text-slate-900">
          Complex tier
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
                caption={`At the ${key} tier, by ${ctx.basis.median}`}
                rows={tier.window.map((row) => ({ name: `${row.rank}. ${row.name}`, amount: usd(row.median), chosen: row.isSelf }))}
              />
            );
          })}
        </div>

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
              {CASE_EXPENSE_NOTE} {CLOSING_FEE_NOTE}
            </p>
          </div>
        )}

        <h3 className="mt-8 text-xl font-semibold text-slate-900">
          Worked calculations
        </h3>
        <div className="mt-3 space-y-4">
          {[...calculationBlocks(ctx, matterLabel), ...extraCalculations(ctx, matterLabel)].map((block) => (
            <p key={block.lead} className="max-w-read text-base text-slate-700">
              <span>{block.lead}</span> {proseStates(block.body)}
            </p>
          ))}
        </div>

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
  );
}

export type { Props as StateCostAnalysisProps };
