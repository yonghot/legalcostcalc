import { axisTicks, type Chart } from "@/lib/seo/charts";
import { formatCurrency } from "@/lib/utils/format";

// Twice the width a 360px phone leaves for the figure, so 2px here are 1px on the screen.
export const PHONE_WIDTH = 656;
const SIDE = 28;
const INNER = PHONE_WIDTH - SIDE * 2;
const INK = "#0F172A";
const MUTED = "#475569";
const GRID = "#E2E8F0";
const BRAND = "#0D9488";

export type Op =
  | { kind: "text"; text: string; x: number; y: number; width: number; size: number; color: string; align: "flex-start" | "center" | "flex-end" }
  | { kind: "box"; x: number; y: number; width: number; height: number; color: string; radius: string }
  | { kind: "dash"; x: number; y: number; width: number; height: number };

export const phonePath = (chart: Pick<Chart, "file">): string => `/charts/${phoneFile(chart.file)}`;

export const phoneFile = (file: string): string => file.replace(/\.png$/, "-phone.png");

/** Measured on the drawn font: words take 0.44 to 0.5 of the size per letter, amounts up to 0.585. */
export const textWidth = (text: string, size: number): number => text.length * size * (/[a-z]/i.test(text) ? 0.51 : 0.59);

export function wrap(text: string, size: number, width: number): string[] {
  const lines: string[] = [];
  for (const word of text.split(" ")) {
    const last = lines[lines.length - 1];
    if (last !== undefined && textWidth(`${last} ${word}`, size) <= width) lines[lines.length - 1] = `${last} ${word}`;
    else lines.push(word);
  }
  return lines;
}

export function phoneChart(chart: Chart, footer: readonly string[]): { width: number; height: number; ops: Op[] } {
  const ops: Op[] = [];
  let y = 28;
  const put = (text: string, x: number, top: number, width: number, size: number, color: string, align: "flex-start" | "center" | "flex-end" = "flex-start") =>
    ops.push({ kind: "text", text, x, y: top, width, size, color, align });
  const say = (text: string, size: number, color: string, left = SIDE) => {
    for (const line of wrap(text, size, PHONE_WIDTH - SIDE - left)) {
      put(line, left, y, PHONE_WIDTH - SIDE - left, size, color);
      y += Math.round(size * 1.3);
    }
  };
  say(chart.title, 36, INK);
  y += 6;
  say(chart.subtitle, 25, MUTED);
  y += 24;

  if (chart.body.kind === "rows") {
    const { rows, markerLabel } = chart.body;
    ops.push({ kind: "box", x: SIDE + 2, y: y + 2, width: 5, height: 28, color: INK, radius: "0" });
    say(markerLabel, 25, MUTED, SIDE + 24);
    y += 20;
    const ticks = axisTicks(Math.max(...rows.map((r) => Math.max(r.to, r.marker))));
    const highest = ticks[ticks.length - 1]!;
    const xOf = (value: number) => SIDE + (value / highest) * INNER;
    const oneLine = rows.every((r) => textWidth(r.label, 28) + 20 + textWidth(r.value, 25) <= INNER);
    const grid = { at: ops.length, top: y };
    const clear = (text: string, size: number, x: number) =>
      ops.push({ kind: "box", x: x - 4, y, width: textWidth(text, size) + 8, height: Math.round(size * 1.32), color: "#FFFFFF", radius: "0" });
    for (const row of rows) {
      if (oneLine) {
        clear(row.label, 28, SIDE);
        clear(row.value, 25, SIDE + INNER - textWidth(row.value, 25));
        put(row.label, SIDE, y, INNER, 28, INK);
        put(row.value, SIDE, y + 3, INNER, 25, MUTED, "flex-end");
        y += 40;
      } else {
        clear(row.label, 28, SIDE);
        say(row.label, 28, INK);
        clear(row.value, 25, SIDE);
        say(row.value, 25, MUTED);
        y += 6;
      }
      ops.push({
        kind: "box",
        x: xOf(row.from),
        y,
        width: Math.max(4, xOf(row.to) - xOf(row.from)),
        height: 18,
        color: BRAND,
        radius: row.from === 0 ? "0 6px 6px 0" : "6px",
      });
      const at = Math.min(Math.max(xOf(row.marker), SIDE + 4), SIDE + INNER - 4);
      ops.push({ kind: "box", x: at - 4, y: y - 5, width: 8, height: 28, color: "#FFFFFF", radius: "0" });
      ops.push({ kind: "box", x: at - 2, y: y - 5, width: 5, height: 28, color: INK, radius: "0" });
      y += 18 + 26;
    }
    y -= 8;
    const every = Math.ceil((textWidth(formatCurrency(highest), 23) + 16) / (INNER / (ticks.length - 1)));
    const lines: Op[] = ticks.map((tick) => ({ kind: "box", x: Math.min(xOf(tick), SIDE + INNER - 1), y: grid.top, width: 1, height: y - grid.top, color: GRID, radius: "0" }));
    ops.splice(grid.at, 0, ...lines);
    ticks.forEach((tick, i) => {
      if (i % every !== 0) return;
      const align = i === 0 ? "flex-start" : i === ticks.length - 1 ? "flex-end" : "center";
      put(formatCurrency(tick), align === "flex-start" ? SIDE : align === "flex-end" ? SIDE + INNER - 140 : xOf(tick) - 70, y + 8, 140, 23, MUTED, align);
    });
    y += 60;
  } else {
    const { columns, reference, first, last } = chart.body;
    say(first, 25, INK);
    say(last, 25, INK);
    y += 24;
    const top = y;
    const bottom = top + 380;
    const ticks = axisTicks(Math.max(...columns.map((c) => c.to)));
    const highest = ticks[ticks.length - 1]!;
    const left = SIDE + textWidth(formatCurrency(highest), 23) + 14;
    const right = SIDE + INNER;
    const yOf = (value: number) => bottom - (value / highest) * (bottom - top);
    for (const tick of ticks) {
      ops.push({ kind: "box", x: left, y: yOf(tick), width: right - left, height: 1, color: GRID, radius: "0" });
      put(formatCurrency(tick), SIDE, yOf(tick) - 15, left - 14 - SIDE, 23, MUTED, "flex-end");
    }
    const pitch = (right - left) / columns.length;
    const bar = Math.min(40, pitch * 0.7);
    columns.forEach((column, i) =>
      ops.push({
        kind: "box",
        x: left + pitch * i + (pitch - bar) / 2,
        y: yOf(column.to),
        width: bar,
        height: yOf(column.from) - yOf(column.to),
        color: BRAND,
        radius: column.from === 0 ? "3px 3px 0 0" : "3px",
      }),
    );
    if (reference !== null) {
      ops.push({ kind: "dash", x: left, y: yOf(reference) - 1, width: right - left, height: 0 });
      put(`Midpoint ${formatCurrency(reference)}`, left, yOf(reference) - 38, right - left, 25, INK, "flex-end");
    }
    put(`One bar for each of ${columns.length === 51 ? "50 states and DC" : `${columns.length} states`}`, SIDE, bottom + 12, INNER, 23, MUTED, "center");
    y = bottom + 66;
  }

  for (const line of footer) say(line, 21, MUTED);
  return { width: PHONE_WIDTH, height: Math.ceil(y + 20), ops };
}
