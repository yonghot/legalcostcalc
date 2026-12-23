import type { Metadata } from "next";
import { GET } from "@/app/charts/[file]/route";

export interface ShareImage {
  url: string;
  width: number;
  height: number;
  alt: string;
}

export const ogImages = (meta: Metadata): ShareImage[] =>
  (meta.openGraph as { images?: ShareImage[] } | undefined)?.images ?? [];

export const usd = (n: number) => `$${Math.round(n).toString().replace(/\B(?=(\d{3})+$)/g, ",")}`;

export async function renderChart(file: string) {
  const res = await GET(new Request(`https://example.test/charts/${file}`), { params: Promise.resolve({ file }) });
  if (res.status !== 200) return { status: res.status, format: "", width: 0, height: 0 };
  const png = Buffer.from(await res.arrayBuffer());
  return { status: 200, format: png.toString("latin1", 1, 4), width: png.readUInt32BE(16), height: png.readUInt32BE(20) };
}
