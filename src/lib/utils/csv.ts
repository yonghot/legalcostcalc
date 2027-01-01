const escape = (value: string): string => (/[",\r\n]/.test(value) ? `"${value.replace(/"/g, '""')}"` : value);

export function toCsv(rows: readonly Record<string, string>[]): string {
  const header = Object.keys(rows[0]!);
  return [header, ...rows.map((row) => Object.values(row))].map((line) => line.map(escape).join(",")).join("\n") + "\n";
}

export const csvHeaders = (filename: string): Record<string, string> => ({
  "Content-Type": "text/csv; charset=utf-8",
  "Content-Disposition": `attachment; filename="${filename}"`,
  "Cache-Control": "public, max-age=0, s-maxage=604800, stale-while-revalidate=86400",
});
