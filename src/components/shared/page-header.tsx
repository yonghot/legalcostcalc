import type { ReactNode } from "react";
import { Breadcrumbs, type BreadcrumbTrailItem } from "@/components/seo/breadcrumbs";
import { PageMeta, type PageMetaProps } from "@/components/shared/page-meta";

interface PageHeaderProps extends Omit<PageMetaProps, "className"> {
  breadcrumbs?: BreadcrumbTrailItem[];
  title: ReactNode;
  lead?: ReactNode;
}

export function PageHeader({ breadcrumbs, title, lead, updated, style, byline }: PageHeaderProps) {
  return (
    <header data-visit-section="top" className="pt-4 sm:pt-6">
      {breadcrumbs && <Breadcrumbs items={breadcrumbs} className="mb-3" />}
      <h1 className="text-3xl font-bold text-slate-900 sm:text-4xl">{title}</h1>
      {lead && <p className="mt-3 max-w-read text-base text-slate-700">{lead}</p>}
      <PageMeta updated={updated} style={style} byline={byline} className="mt-3" />
    </header>
  );
}
