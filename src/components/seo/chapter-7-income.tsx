import { IncomeLineLink } from "@/components/calculator/income-line-link";
import { FactSourceLinks } from "@/components/seo/fact-source-links";
import { FeeSchedule } from "@/components/shared/fee-schedule";
import { Section } from "@/components/shared/section";
import {
  CHAPTER_7_BASICS_SOURCE,
  INCOME_FORM_SOURCE,
  INCOME_LINE_STEP,
  INCOME_LINES_FROM,
  INCOME_LINES_READ_ON,
  INCOME_LINES_SOURCE,
  incomeLine,
} from "@/lib/constants/chapter7-income";
import { formatDate } from "@/lib/content-dates";
import { formatCurrency } from "@/lib/utils/format";
import { peopleText } from "@/lib/utils/income-line";

export function Chapter7Income({ stateCode, where }: { stateCode: string; where: string }) {
  return (
    <Section id="chapter-7-income" heading={`The income line for Chapter 7 in ${where}`}>
      <p className="max-w-read text-base text-slate-700">
        The court&apos;s means test first compares a household&apos;s income for a year, before taxes, with these amounts. Over
        them, living expenses come off before anything is decided. The fee waiver above has a lower line of its own.
      </p>
      <FeeSchedule
        caption={`Median family income a year in ${where}, for cases filed from ${formatDate(INCOME_LINES_FROM, "day")}`}
        showCaption
        rows={[
          ...[1, 2, 3, 4].map((people) => ({ name: peopleText(people), amount: formatCurrency(incomeLine(stateCode, people)) })),
          { name: "Each person more", amount: formatCurrency(INCOME_LINE_STEP) },
        ]}
        className="mt-4 max-w-read"
      />
      <p className="mt-3 max-w-read text-base text-slate-700">
        <IncomeLineLink stateCode={stateCode}>Compare an income with the line</IncomeLineLink>{" "}
        and see what counts as income.
      </p>
      <p className="mt-3 max-w-note text-sm text-slate-600">
        Read {formatDate(INCOME_LINES_READ_ON, "day")}: <FactSourceLinks sources={[INCOME_LINES_SOURCE, INCOME_FORM_SOURCE, CHAPTER_7_BASICS_SOURCE]} />.
      </p>
    </Section>
  );
}
