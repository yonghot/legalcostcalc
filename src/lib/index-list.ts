import policyData from "@/data/index-policy.json";

const { keep, exceptions, noindex } = policyData as { keep: string[] | null; exceptions: string[]; noindex: string[] };
const listed = keep === null ? null : new Set([...keep, ...exceptions]);
const excluded = new Set(noindex);

// Client-safe twin of index-policy's isIndexable, which pulls the facts and rate data.
export const isListedPage = (path: string): boolean => !excluded.has(path) && (listed === null || listed.has(path));
