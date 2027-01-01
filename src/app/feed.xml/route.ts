import { buildPagesFeed } from "@/lib/pages-feed";

export const dynamic = "force-static";

export function GET() {
  return new Response(buildPagesFeed(), {
    headers: { "Content-Type": "application/atom+xml; charset=utf-8" },
  });
}
