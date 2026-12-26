export interface FeeLineParts {
  name: string;
  /** What the line's closing parentheses hold; null when the line has none. */
  amount: string | null;
}

export interface FeeRow {
  name: string;
  amount: string | null;
  detail: string | null;
}

/** An amount short enough to stand at the end of a line: money, a monthly fee, or a share of something. */
const SHORT_AMOUNT = /^(?:\$[\d,]+(?:[–-]\$?[\d,]+)?(?:\/month)?|\d+(?:-\d+)?% of [a-z]+)$/;

export function splitFeeLine(line: string): FeeLineParts {
  if (line.endsWith(")")) {
    let depth = 0;
    for (let i = line.length - 1; i > 0; i--) {
      if (line[i] === ")") depth++;
      else if (line[i] === "(" && --depth === 0) {
        if (line[i - 1] === " ") return { name: line.slice(0, i - 1), amount: line.slice(i + 1, -1) };
        break;
      }
    }
  }
  return { name: line, amount: null };
}

/** "$50-$100" and "33% – 40%" as one kind of range: "$50–$100", "33%–40%". */
export const rangeText = (amount: string): string => amount.replace(/(\d%?) ?[-–] ?(?=\$?\d)/g, "$1–");

const datesInWords = (text: string) =>
  text.replace(/\b\d{4}-\d{2}-\d{2}\b/g, (day) =>
    new Date(day).toLocaleDateString("en-US", { timeZone: "UTC", year: "numeric", month: "long", day: "numeric" }),
  );

/** A fee line that is shown whole. */
export const feeLineText = (line: string): string => rangeText(datesInWords(line));

/** A fee line as a row of a fee schedule: words that are not a plain amount go under the name. */
export function feeRow(line: string): FeeRow {
  const { name, amount } = splitFeeLine(line);
  const short = amount !== null && SHORT_AMOUNT.test(amount);
  return { name, amount: short ? amount : null, detail: short || amount === null ? null : rangeText(datesInWords(amount)) };
}
