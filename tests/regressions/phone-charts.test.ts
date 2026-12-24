import { createElement } from "react";
import { renderToStaticMarkup } from "react-dom/server";
import { describe, expect, it } from "vitest";
import { GET, generateStaticParams } from "@/app/charts/[file]/route";
import { ChartFigure } from "@/components/seo/chart-figure";
import { phoneFooter } from "@/lib/seo/chart-footer";
import { allCharts, chartPath } from "@/lib/seo/charts";
import { PHONE_WIDTH, phoneChart, phoneFile, phonePath, textWidth } from "@/lib/seo/phone-chart";

const charts = [...allCharts().values()];

describe("a phone gets its own drawing of every chart, not the right half cut off", () => {
  it("every chart has a phone file, and no two charts share one", () => {
    const files = generateStaticParams().map((p) => p.file);
    expect(new Set(files).size).toBe(charts.length * 2);
    for (const chart of charts) expect(files).toContain(phoneFile(chart.file));
  });

  it("the figure sends the phone file below 640px and needs no sideways scrolling", () => {
    for (const chart of charts) {
      const html = renderToStaticMarkup(createElement(ChartFigure, { chart }));
      const { width, height } = phoneChart(chart, phoneFooter(chart));
      expect(html).toContain(`<source media="(max-width: 639px)" srcSet="${phonePath(chart)}" width="${width}" height="${height}"/>`);
      expect(html).toContain(`src="${chartPath(chart)}"`);
      expect(html).not.toMatch(/overflow-x-auto|\bmin-w-/);
    }
  });

  it("every word and mark stays inside the picture, and no line of text touches the next", () => {
    for (const chart of charts) {
      const { width, height, ops } = phoneChart(chart, phoneFooter(chart));
      expect(width).toBe(PHONE_WIDTH);
      const rows: { top: number; bottom: number; left: number; right: number; text: string }[] = [];
      for (const op of ops) {
        expect(op.x, chart.file).toBeGreaterThanOrEqual(0);
        expect(op.x + op.width, chart.file).toBeLessThanOrEqual(width);
        if (op.kind !== "text") {
          expect(op.y + op.height, chart.file).toBeLessThanOrEqual(height);
          continue;
        }
        expect(op.y + op.size * 1.2, chart.file).toBeLessThanOrEqual(height);
        const w = textWidth(op.text, op.size);
        expect(w, `${chart.file}: ${op.text}`).toBeLessThanOrEqual(op.width + 1);
        const left = op.align === "flex-start" ? op.x : op.align === "center" ? op.x + (op.width - w) / 2 : op.x + op.width - w;
        rows.push({ top: op.y, bottom: op.y + op.size * 1.1, left, right: left + w, text: op.text });
      }
      for (const [i, a] of rows.entries())
        for (const b of rows.slice(i + 1))
          expect(a.top < b.bottom && b.top < a.bottom && a.left < b.right && b.left < a.right, `${chart.file}: "${a.text}" on "${b.text}"`).toBe(false);
    }
  });

  it("draws a PNG of the promised size", async () => {
    const chart = charts.find((c) => c.body.kind === "columns")!;
    const response = await GET(new Request("http://localhost/"), { params: Promise.resolve({ file: phoneFile(chart.file) }) });
    const png = Buffer.from(await response.arrayBuffer());
    expect([png.readUInt32BE(16), png.readUInt32BE(20)]).toEqual([PHONE_WIDTH, phoneChart(chart, phoneFooter(chart)).height]);
  }, 30000);
});
