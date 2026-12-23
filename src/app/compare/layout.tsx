import { Metadata } from "next";
import { WebPageSchema } from "@/components/seo/web-page-schema";
import { getFamilyDate } from "@/lib/content-dates";
import { buildMeta } from "@/lib/seo";
import { chartImage, chartPath, matterTypeChart } from "@/lib/seo/charts";

export const metadata: Metadata = buildMeta({
  title: "Compare Legal Costs: State vs. State, Category vs. Category",
  description:
    "Compare legal costs between states or across different legal categories. Side-by-side cost comparison for divorce, DUI, bankruptcy, and more.",
  path: "/compare",
  skipFit: true,
  image: chartImage(matterTypeChart()),
});

export default function CompareLayout({
  children,
}: {
  children: React.ReactNode;
}) {
  return (
    <>
      <WebPageSchema
        name="Compare Legal Costs"
        description="Compare legal costs between US states or across different legal categories with side-by-side cost breakdowns."
        path="/compare"
        dateModified={getFamilyDate("page:compare")?.date}
        image={chartPath(matterTypeChart())}
      />
      {children}
    </>
  );
}
