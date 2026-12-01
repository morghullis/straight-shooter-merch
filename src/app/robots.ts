import type { MetadataRoute } from "next";

import { AI_CRAWLERS, PRIVATE_PATHS, absoluteUrl, isPreviewDeploy } from "@/lib/seo";

/**
 * Search engines and AI assistants may read every public page. Deploy previews are readable too, so
 * crawlers see their noindex (meta tag + Netlify's header) and keep them out of results (a blocked
 * page could still be listed without its content); the private paths stay closed everywhere.
 */
export default function robots(): MetadataRoute.Robots {
  if (isPreviewDeploy) return { rules: { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS } };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
