import { factsByState, type FactKey, type OfficialFact } from "@/lib/services/official-facts-service";
import { STATES } from "@/lib/constants/states";

export interface StatFigure {
  id: string;
  key: FactKey;
  label: string;
  what: string;
}

/** The columns of the page, both downloads and the Dataset JSON-LD. */
export const STAT_FIGURES: readonly StatFigure[] = [
  { id: "small-claims-limit", key: "small-claims/claim-limit", label: "Small claims limit", what: "The largest claim small claims court takes." },
  { id: "small-estate-limit", key: "estate-planning/small-estate-limit", label: "Small estate limit", what: "Up to this size an estate can use a shorter process than full probate." },
  { id: "injury-time-limit", key: "personal-injury/time-limit", label: "Time limit to sue for an injury", what: "How long a person has to file an injury lawsuit." },
  { id: "transfer-tax", key: "real-estate/transfer-tax", label: "Transfer tax on a home sale", what: "The state tax or fee when real estate changes hands." },
  { id: "divorce-filing-fee", key: "divorce/filing-fee", label: "Divorce filing fee", what: "What the court charges to file for divorce." },
  { id: "divorce-waiting-period", key: "divorce/waiting-period", label: "Divorce waiting period", what: "The wait the law sets before a divorce can be finished." },
];

export interface StatStateRow {
  code: string;
  name: string;
  slug: string;
  facts: readonly OfficialFact[];
}

export interface StatTable extends StatFigure {
  states: StatStateRow[];
  notRead: string[];
}

export function buildStatistics(): StatTable[] {
  return STAT_FIGURES.map((figure) => {
    const byState = factsByState(figure.key);
    return {
      ...figure,
      states: STATES.flatMap(({ code, name, slug }) => {
        const facts = byState.get(code);
        return facts ? [{ code, name, slug, facts }] : [];
      }),
      notRead: STATES.filter((state) => !byState.has(state.code)).map((state) => state.name),
    };
  });
}

/** One line of a download: one figure of one state, with its own source and day. */
export function statisticsRows(): Record<string, string>[] {
  return buildStatistics().flatMap((table) =>
    table.states.flatMap(({ code, name, facts }) =>
      facts.map((fact) => ({
        state_code: code,
        state: name,
        figure: table.id,
        place: fact.place ?? "",
        amount: fact.amount ?? "",
        summary: fact.summary,
        exceptions: fact.exceptions.join(" "),
        upcoming_date: fact.upcoming?.date ?? "",
        upcoming_change: fact.upcoming?.change ?? "",
        source_name: fact.sources.map((source) => source.label).join(" | "),
        source_url: fact.sources.map((source) => source.url).join(" | "),
        date_read: fact.checkedOn,
      })),
    ),
  );
}

// Still imported by state-page files of another owner; delete once they are rewritten.
export const CLOSING_FEE_NOTE =
  "Real estate closing figures are estimated attorney fees for a closing, not total closing costs.";
export const DC_COUNTED = "Counts of states include the District of Columbia.";
