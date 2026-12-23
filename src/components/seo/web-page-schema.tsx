import { CANONICAL_ORIGIN, SITE_NAME } from "@/lib/seo";
import { publisherNode, safeJsonLd } from "@/lib/utils/json-ld";

interface WebPageSchemaProps {
  type?: "WebPage" | "AboutPage";
  name: string;
  description: string;
  path: string;
  /** Date of the page's last content change. */
  dateModified: string | undefined;
  /** Site-relative URL of the page's data chart. */
  image?: string;
}

export function WebPageSchema({ type = "WebPage", name, description, path, dateModified, image }: WebPageSchemaProps) {
  const schema = {
    "@context": "https://schema.org",
    "@type": type,
    name,
    description,
    url: `${CANONICAL_ORIGIN}${path}`,
    ...(image ? { image: `${CANONICAL_ORIGIN}${image}` } : {}),
    ...(dateModified ? { dateModified } : {}),
    author: publisherNode(),
    publisher: publisherNode(),
    isPartOf: { "@type": "WebSite", name: SITE_NAME, url: CANONICAL_ORIGIN },
  };

  return <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: safeJsonLd(schema) }} />;
}
