export function formatCurrency(amount: number): string {
  return new Intl.NumberFormat("en-US", {
    style: "currency",
    currency: "USD",
    maximumFractionDigits: 0,
  }).format(amount);
}

export function hostLabel(url: string): string {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}

export function aOrAn(label: string, capitalize = false): string {
  const word = /^\$?(?:[aeiou]|8|1[18](?!\d))/i.test(label.trim()) ? "an" : "a";
  if (!capitalize) return word;
  return word === "an" ? "An" : "A";
}

export function labelSources(urls: string[]): { url: string; label: string }[] {
  const hostOf = (url: string) => {
    try {
      return new URL(url).hostname.replace(/^www\./, "");
    } catch {
      return null;
    }
  };
  const counts = new Map<string, number>();
  for (const url of urls) {
    const host = hostOf(url);
    if (host) counts.set(host, (counts.get(host) ?? 0) + 1);
  }
  return urls.map((url) => {
    const host = hostOf(url);
    if (!host) return { url, label: "cited source" };
    if ((counts.get(host) ?? 0) < 2) return { url, label: host };
    const parsed = new URL(url);
    return { url, label: `${host}${parsed.pathname.replace(/\/+$/, "")}${parsed.search}` };
  });
}

export const oneDecimal = (value: number): number => Math.round(value * 10) / 10;

/** Rounds the size before applying the sign, so a table cell and a sentence on the same gap print the same percent. */
export function percentDiff(value: number, base: number): number {
  const size = Math.round((Math.abs(value - base) / base) * 100);
  return value < base && size > 0 ? -size : size;
}

export function joinList(items: readonly string[]): string {
  if (items.length <= 2) return items.join(" and ");
  return `${items.slice(0, -1).join(", ")} and ${items[items.length - 1]}`;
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

