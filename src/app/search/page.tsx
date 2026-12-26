import { DisclaimerNote } from "@/components/shared/disclaimer";
import { PageHeader } from "@/components/shared/page-header";
import { SiteSearch } from "@/components/shared/site-search";
import { BreadcrumbSchema } from "@/components/seo/breadcrumb-schema";
import { INDEXED_PAGES } from "@/lib/index-policy";
import { buildMeta } from "@/lib/seo";
import { PAGE_WIDTH } from "@/lib/utils/styles";

const BREADCRUMBS = [
  { name: "Home", href: "/" },
  { name: "Search", href: "/search" },
];

export const metadata = buildMeta({
  title: "Search Legal Cost Pages",
  description:
    "Search LegalCostCalc for legal cost pages by state or matter type (divorce, DUI, bankruptcy, and more).",
  path: "/search",
  skipFit: true,
  robots: { index: false, follow: true },
});

export default function SearchPage() {
  return (
    <div className="pb-16">
      <BreadcrumbSchema items={BREADCRUMBS} />
      <DisclaimerNote />
      <div className={PAGE_WIDTH}>
        <PageHeader breadcrumbs={BREADCRUMBS} title="Search Legal Cost Pages" />
        <SiteSearch pages={INDEXED_PAGES.map((p) => [p.state.code, p.category.slug] as const)} />
      </div>
    </div>
  );
}
