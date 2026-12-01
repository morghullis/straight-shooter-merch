import { cacheLife, cacheTag } from "next/cache";

import { catalogOrder, site } from "@/config/site";
import { getAnnouncements, getCollections, getFaqs, getPolicies, getProducts, type Product } from "@/lib/catalog";
import { formatMoney } from "@/lib/format";
import { absoluteUrl } from "@/lib/seo";

/** One line of plain text: no line breaks, no Markdown link brackets, at most `max` characters. */
function oneLine(text: string, max = 220): string {
  const flat = text.replace(/\s+/g, " ").replace(/[[\]]/g, "").trim();
  if (flat.length <= max) return flat;
  return `${flat.slice(0, max).replace(/\s+\S*$/, "")}…`;
}

function priceOf(product: Product): string {
  const amounts = product.variants.map((v) => Number(v.price.amount)).filter((n) => Number.isFinite(n));
  const currency = product.price.currencyCode;
  if (!amounts.length) return formatMoney(product.price.amount, currency);
  const low = Math.min(...amounts);
  const high = Math.max(...amounts);
  return low === high ? formatMoney(low, currency) : `${formatMoney(low, currency)}–${formatMoney(high, currency)}`;
}

function optionsOf(product: Product): string {
  return product.options
    .filter((o) => o.values.length > 1 || !/^title$/i.test(o.name))
    .map((o) => `${o.name}: ${o.values.join(", ")}`)
    .join("; ");
}

/**
 * The site as an AI assistant reads it best (https://llmstxt.org): what the shop is, every collection
 * and product with its price, sizes and colours, the current offers and where the help pages are.
 * Built from Shopify, so it follows the store; refreshed with the catalog.
 */
export async function buildLlmsTxt(): Promise<string> {
  "use cache";
  cacheLife("catalog");
  cacheTag("products", "collections", "discounts");

  const [products, collections, announcements, policies, faqs] = await Promise.all([
    getProducts(),
    getCollections(),
    getAnnouncements(),
    getPolicies(),
    getFaqs(),
  ]);

  const lines: string[] = [
    `# ${site.name}`,
    "",
    `> ${site.description}`,
    "",
    `${site.name} (${absoluteUrl("/")}) is the online store for Stephen A. Smith merchandise: apparel and accessories from his shows and lines, sold in US dollars. Checkout and order tracking run on Shopify at the store's checkout address.`,
    "",
  ];

  if (announcements.length) {
    lines.push("## Current offers", "");
    for (const a of announcements) lines.push(`- ${oneLine(a.text)}`);
    lines.push("");
  }

  // The Shopify collection that only sets the order ("shop-all") is the same page as /collections/all.
  lines.push("## Collections", "");
  for (const c of collections.filter((c) => c.handle !== catalogOrder.collection)) {
    const about = c.description ? `: ${oneLine(c.description)}` : "";
    lines.push(`- [${oneLine(c.title, 80)}](${absoluteUrl(`/collections/${c.handle}`)})${about}`);
  }
  lines.push("");

  lines.push("## Products", "");
  for (const p of products) {
    const facts = [priceOf(p), p.productType, p.collectionLabel, p.availableForSale ? null : "sold out", optionsOf(p)].filter(Boolean).join(" · ");
    const about = p.description ? ` ${oneLine(p.description)}` : "";
    lines.push(`- [${oneLine(p.title, 100)}](${absoluteUrl(`/products/${p.handle}`)}): ${facts}.${about}`);
  }
  lines.push("");

  lines.push("## Help", "");
  if (faqs.length) {
    const topics = faqs.map((s) => s.title).join(", ");
    lines.push(`- [FAQ](${absoluteUrl("/faq")}): ${oneLine(topics)}`);
  }
  for (const p of policies) lines.push(`- [${p.title}](${absoluteUrl(`/policies/${p.handle}`)})`);
  lines.push(`- [Contact](${absoluteUrl("/contact")}): questions about an order, sizes or a return; a person answers by email.`);
  lines.push("");

  return lines.join("\n");
}
