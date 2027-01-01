import { formatDate } from "@/lib/content-dates";
import { CANONICAL_ORIGIN, SITE_NAME } from "@/lib/seo";

export function citationFor(title: string, path: string, updated: string | null): string {
  const date = updated ? `, last updated ${formatDate(updated, "day")}` : "";
  return `${SITE_NAME}, "${title}"${date}, ${CANONICAL_ORIGIN}${path}`;
}
