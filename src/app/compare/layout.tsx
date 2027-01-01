import { Metadata } from "next";
import { WebPageSchema } from "@/components/seo/web-page-schema";
import { getFamilyDate } from "@/lib/content-dates";
import { buildMeta } from "@/lib/seo";

const DESCRIPTION =
  "Put two states side by side: each state's average hourly lawyer rate times your hours, plus the filing fee where it is one amount.";

export const metadata: Metadata = buildMeta({
  title: "Compare Lawyer Costs Between Two States",
  description: DESCRIPTION,
  path: "/compare",
  skipFit: true,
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
        description={DESCRIPTION}
        path="/compare"
        dateModified={getFamilyDate("page:compare")?.date}
      />
      {children}
    </>
  );
}
