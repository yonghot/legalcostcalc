import { ImageResponse } from "next/og";
import { CHART_SIZE, allCharts, axisTicks, type Chart } from "@/lib/seo/charts";
import { CHART_NOTE, phoneFooter, siteLine } from "@/lib/seo/chart-footer";
import { phoneChart, phoneFile } from "@/lib/seo/phone-chart";
import { formatCurrency } from "@/lib/utils/format";

export const dynamic = "force-static";
export const dynamicParams = false;

export function generateStaticParams() {
  return [...allCharts().keys()].flatMap((file) => [{ file }, { file: phoneFile(file) }]);
}

const INK = "#0F172A";
const MUTED = "#475569";
const FAINT = "#64748B";
const GRID = "#E2E8F0";
const BAND = "#F1F5F9";
const BRAND = "#0D9488";
const MARGIN = 48;
const PLOT_TOP = 158;
const PLOT_BOTTOM = 530;
const PLOT_HEIGHT = PLOT_BOTTOM - PLOT_TOP;
const ROWS_TOP = 172;

const RIGHT_EDGE = CHART_SIZE.width - MARGIN;

// Satori measures word by word and leaves uneven gaps; one unbroken run keeps them even.
const keepTogether = (text: string) => text.replaceAll(" ", "\u00a0");

type Box = { left: number; top: number; width?: number; height?: number };

function Text({
  children,
  size,
  color = INK,
  align = "flex-start",
  ...box
}: Box & { children: string; size: number; color?: string; align?: "flex-start" | "center" | "flex-end" }) {
  return (
    <div
      style={{
        position: "absolute",
        display: "flex",
        justifyContent: align,
        whiteSpace: "nowrap",
        fontSize: size,
        lineHeight: 1.2,
        color,
        ...box,
      }}
    >
      {keepTogether(children)}
    </div>
  );
}

function Mark({ color, radius = "0", ...box }: Required<Box> & { color: string; radius?: string }) {
  return <div style={{ position: "absolute", background: color, borderRadius: radius, ...box }} />;
}

function Rows({ body }: { body: Extract<Chart["body"], { kind: "rows" }> }) {
  const { rows } = body;
  const dense = rows.length > 3;
  const size = dense ? 21 : 30;
  const bar = dense ? 12 : 24;
  const overhang = dense ? 4 : 7;
  const left = MARGIN + 8;
  const right = RIGHT_EDGE - 40;
  const ticks = axisTicks(Math.max(...rows.map((r) => Math.max(r.to, r.marker))));
  const x = (value: number) => left + (value / ticks[ticks.length - 1]!) * (right - left);
  const pitch = (PLOT_BOTTOM - ROWS_TOP) / rows.length;
  const content = size * 1.2 + (dense ? 2 : 14) + bar;
  const band = (i: number) => (dense && i % 2 === 0 ? BAND : "#FFFFFF");
  return (
    <div style={{ display: "flex" }}>
      {rows.map((row, i) => (
        <Mark key={row.label} left={left} top={ROWS_TOP + pitch * i} width={right - left} height={pitch} color={band(i)} />
      ))}
      {ticks.map((tick) => (
        <div key={tick} style={{ display: "flex" }}>
          <Mark left={x(tick)} top={ROWS_TOP} width={1} height={PLOT_BOTTOM - ROWS_TOP} color={GRID} />
          <Text left={x(tick) - 60} top={PLOT_BOTTOM + 8} width={120} align="center" size={20} color={FAINT}>
            {formatCurrency(tick)}
          </Text>
        </div>
      ))}
      {rows.map((row, i) => {
        const textTop = ROWS_TOP + pitch * i + (pitch - content) / 2;
        const barTop = textTop + content - bar;
        return (
          <div key={row.label} style={{ display: "flex" }}>
            <div
              style={{
                position: "absolute",
                left: left + 2,
                top: textTop,
                display: "flex",
                padding: "0 8px 0 6px",
                whiteSpace: "nowrap",
                fontSize: size,
                lineHeight: 1.2,
                background: band(i),
              }}
            >
              <div style={{ minWidth: dense ? 0 : 136, marginRight: 14, color: INK }}>{keepTogether(row.label)}</div>
              <div style={{ color: MUTED }}>{keepTogether(row.value)}</div>
            </div>
            <Mark
              left={x(row.from)}
              top={barTop}
              width={x(row.to) - x(row.from)}
              height={bar}
              color={BRAND}
              radius={row.from === 0 ? "0 4px 4px 0" : "4px"}
            />
            <Mark left={x(row.marker) - 4} top={barTop - overhang} width={8} height={bar + overhang * 2} color={band(i)} />
            <Mark left={x(row.marker) - 2} top={barTop - overhang} width={4} height={bar + overhang * 2} color={INK} />
          </div>
        );
      })}
    </div>
  );
}

function Columns({ body }: { body: Extract<Chart["body"], { kind: "columns" }> }) {
  const { columns, reference, first, last } = body;
  const left = MARGIN + 92;
  const ticks = axisTicks(Math.max(...columns.map((c) => c.to)));
  const y = (value: number) => PLOT_BOTTOM - (value / ticks[ticks.length - 1]!) * PLOT_HEIGHT;
  const pitch = (RIGHT_EDGE - left) / columns.length;
  const bar = Math.min(24, pitch * 0.68);
  const noteSize = 24;
  const covered = Math.ceil((last.length * noteSize * 0.56) / pitch) + 1;
  const clearOfBars = y(Math.max(...columns.slice(-covered).map((c) => c.to))) - 40;
  const lastTop = reference === null || clearOfBars > y(reference) + 6 ? clearOfBars : Math.min(clearOfBars, y(reference) - 74);
  return (
    <div style={{ display: "flex" }}>
      {ticks.map((tick) => (
        <div key={tick} style={{ display: "flex" }}>
          <Mark left={left} top={y(tick)} width={RIGHT_EDGE - left} height={1} color={GRID} />
          <Text left={MARGIN - 20} top={y(tick) - 12} width={100} align="flex-end" size={20} color={FAINT}>
            {formatCurrency(tick)}
          </Text>
        </div>
      ))}
      {columns.map((column, i) => (
        <div key={column.label} style={{ display: "flex" }}>
          <Mark
            left={left + pitch * i + (pitch - bar) / 2}
            top={y(column.to)}
            width={bar}
            height={y(column.from) - y(column.to)}
            color={BRAND}
            radius={column.from === 0 ? "4px 4px 0 0" : "4px"}
          />
          <Text
            left={left + pitch * i - 10}
            top={PLOT_BOTTOM + 5 + (i % 2) * 18}
            width={pitch + 20}
            align="center"
            size={16}
            color={MUTED}
          >
            {column.label}
          </Text>
        </div>
      ))}
      {reference !== null && (
        <div style={{ display: "flex" }}>
          <div
            style={{
              position: "absolute",
              left,
              top: y(reference) - 1,
              width: RIGHT_EDGE - left,
              height: 0,
              borderTop: `2px dashed ${INK}`,
            }}
          />
          <Text left={left} width={RIGHT_EDGE - left} top={y(reference) - 36} align="flex-end" size={24}>
            {`Midpoint ${formatCurrency(reference)}`}
          </Text>
        </div>
      )}
      <Text left={left + 4} top={y(columns[0]!.to) - 40} size={noteSize}>
        {first}
      </Text>
      <Text left={left} width={RIGHT_EDGE - left} top={lastTop} align="flex-end" size={noteSize}>
        {last}
      </Text>
    </div>
  );
}

const HEADERS = { "Cache-Control": "public, max-age=86400" };

function phoneImage(chart: Chart) {
  const { width, height, ops } = phoneChart(chart, phoneFooter(chart));
  return new ImageResponse(
    (
      <div style={{ position: "relative", display: "flex", width: "100%", height: "100%", background: "#FFFFFF" }}>
        {ops.map((op, i) =>
          op.kind === "text" ? (
            <Text key={i} left={op.x} top={op.y} width={op.width} size={op.size} color={op.color} align={op.align}>
              {op.text}
            </Text>
          ) : op.kind === "box" ? (
            <Mark key={i} left={op.x} top={op.y} width={op.width} height={op.height} color={op.color} radius={op.radius} />
          ) : (
            <div
              key={i}
              style={{ position: "absolute", left: op.x, top: op.y, width: op.width, height: 0, borderTop: `3px dashed ${INK}` }}
            />
          ),
        )}
      </div>
    ),
    { width, height, headers: HEADERS },
  );
}

export async function GET(_request: Request, { params }: { params: Promise<{ file: string }> }) {
  const { file } = await params;
  const phone = [...allCharts().values()].find((c) => phoneFile(c.file) === file);
  if (phone) return phoneImage(phone);
  const chart = allCharts().get(file);
  if (!chart) return new Response("Not found", { status: 404 });
  const { body } = chart;
  return new ImageResponse(
    (
      <div style={{ position: "relative", display: "flex", width: "100%", height: "100%", background: "#FFFFFF" }}>
        <Text left={MARGIN} top={36} size={40}>
          {chart.title}
        </Text>
        <Text left={MARGIN} top={96} size={24} color={MUTED}>
          {chart.subtitle}
        </Text>
        {body.kind === "rows" && (
          <div
            style={{
              position: "absolute",
              left: MARGIN + 8,
              top: 134,
              display: "flex",
              alignItems: "center",
              fontSize: 22,
              lineHeight: 1.2,
              color: MUTED,
            }}
          >
            <div style={{ width: 4, height: 26, marginRight: 12, background: INK }} />
            {keepTogether(body.markerLabel)}
          </div>
        )}
        {body.kind === "rows" ? <Rows body={body} /> : <Columns body={body} />}
        <Text left={MARGIN} top={584} size={18} color={FAINT}>
          {CHART_NOTE}
        </Text>
        <Text left={0} width={RIGHT_EDGE} top={584} align="flex-end" size={18} color={FAINT}>
          {siteLine(chart)}
        </Text>
      </div>
    ),
    { ...CHART_SIZE, headers: HEADERS },
  );
}
