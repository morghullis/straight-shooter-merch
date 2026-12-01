import type { MetadataRoute } from "next";

import { AI_CRAWLERS, PRIVATE_PATHS, absoluteUrl, isPreviewDeploy } from "@/lib/seo";

/** Search engines and AI assistants may read every public page; deploy previews stay out entirely. */
export default function robots(): MetadataRoute.Robots {
  if (isPreviewDeploy) return { rules: { userAgent: "*", disallow: "/" } };
  return {
    rules: [
      { userAgent: "*", allow: "/", disallow: PRIVATE_PATHS },
      { userAgent: AI_CRAWLERS, allow: "/", disallow: PRIVATE_PATHS },
    ],
    sitemap: absoluteUrl("/sitemap.xml"),
  };
}
