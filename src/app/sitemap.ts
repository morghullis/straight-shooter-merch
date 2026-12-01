import type { MetadataRoute } from "next";

import { catalogOrder } from "@/config/site";
import { getCollections, getFaqs, getPolicies, getProducts } from "@/lib/catalog";
import { absoluteUrl } from "@/lib/seo";

/** Every public page, read from the store: the home page, collections, products (with photos), help pages. */
export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const [products, collections, policies, faqs] = await Promise.all([getProducts(), getCollections(), getPolicies(), getFaqs()]);
  return [
    { url: absoluteUrl("/"), changeFrequency: "daily", priority: 1 },
    // The Shopify collection that only sets the order ("shop-all") is the same page as /collections/all.
    ...collections
      .filter((c) => c.handle !== catalogOrder.collection)
      .map((c) => ({ url: absoluteUrl(`/collections/${c.handle}`), changeFrequency: "daily" as const, priority: 0.8 })),
    ...products.map((p) => ({
      url: absoluteUrl(`/products/${p.handle}`),
      changeFrequency: "weekly" as const,
      priority: 0.9,
      images: p.images.slice(0, 4).map((i) => i.url),
    })),
    ...(faqs.length ? [{ url: absoluteUrl("/faq"), changeFrequency: "monthly" as const, priority: 0.5 }] : []),
    { url: absoluteUrl("/contact"), changeFrequency: "yearly", priority: 0.4 },
    ...policies.map((p) => ({ url: absoluteUrl(`/policies/${p.handle}`), changeFrequency: "yearly" as const, priority: 0.3 })),
  ];
}
