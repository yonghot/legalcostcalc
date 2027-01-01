export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function aOrAn(label: string, capitalize = false): string {
  const word = /^\$?(?:[aeiou]|8|1[18](?!\d))/i.test(label.trim()) ? "an" : "a";
  if (!capitalize) return word;
  return word === "an" ? "An" : "A";
}

export function joinList(items: readonly string[]): string {
  if (items.length <= 2) return items.join(" and ");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
}

/** "$215", "$132.50", or "$261 to $376". */
export function formatFee(value: number | readonly [number, number]): string {
  const one = (n: number) => `$${Number.isInteger(n) ? n : n.toFixed(2)}`;
  return typeof value === "number" ? one(value) : `${one(value[0])} to ${one(value[1])}`;
}

export const proseState = (name: string): string => (name === "District of Columbia" ? `the ${name}` : name);

/** Gives every "District of Columbia" in running prose its article, capitalized where it opens a sentence; "District of Columbia law" takes none. */
export const proseStates = (text: string): string =>
  text
    .replace(/(?:\b[Tt]he )?\bDistrict of Columbia\b(?! (?:probate )?law\b)/g, "the District of Columbia")
    .replace(/(^|[.?!] )the District of Columbia/g, "$1The District of Columbia");

export const fillState = (template: string, name: string): string => proseStates(template.replace(/\{state\}/g, name));

export function lowerKeepAcronyms(label: string): string {
  return label
    .split(" ")
    .map((word) => (/^[A-Z]{2,}$/.test(word) ? word : word.toLowerCase()))
    .join(" ");
}

export const titleCase = (label: string): string =>
  label.replace(/\b(?!or\b)[a-z]/g, (letter) => letter.toUpperCase());

export function formatCurrencyRange(low: number, high: number): string {
  return `${formatCurrency(low)} – ${formatCurrency(high)}`;
}

export function slugToTitle(slug: string): string {
  return slug
    .split("-")
    .map((word) => word.charAt(0).toUpperCase() + word.slice(1))
    .join(" ");
}

