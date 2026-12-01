// The live site must be open to search engines and AI assistants; deploy previews must not be. Until
// 2026-12-01 a "noindex" header (and SITE_PREVIEW=1 in every context) kept the real shop out of Google.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("netlify.toml sends no noindex header to every page", () => {
  const toml = readFileSync(new URL("../netlify.toml", import.meta.url), "utf8");
  assert.doesNotMatch(toml, /^\s*X-Robots-Tag\s*=.*noindex/im, "a site-wide noindex header would hide the live shop from search engines");
});

test("robots.txt welcomes search engines and AI assistants on the live site", async () => {
  delete process.env.SITE_PREVIEW;
  const { default: robots } = await import(`../src/app/robots.ts?live=${Date.now()}`);
  const { rules, sitemap } = robots();
  const list = Array.isArray(rules) ? rules : [rules];
  const agents = list.flatMap((r: { userAgent?: string | string[] }) => [r.userAgent ?? []].flat());
  for (const bot of ["*", "GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]) assert.ok(agents.includes(bot), `${bot} is named`);
  assert.ok(list.every((r: { allow?: string | string[] }) => [r.allow ?? []].flat().includes("/")), "every rule allows the site");
  assert.match(String(sitemap), /\/sitemap\.xml$/);
});

test("a product with sizes is a ProductGroup with one Offer per variant (never AggregateOffer)", async () => {
  const { productJsonLd } = await import("../src/lib/product-jsonld");
  const money = (amount: string) => ({ amount, currencyCode: "USD" });
  const image = { url: "https://cdn.shopify.com/a.png", altText: "" };
  const base = { id: "gid://shopify/Product/7", handle: "tee", title: "Tee", description: "A tee.", productType: "Tee", availableForSale: true, featuredImage: image, images: [image], price: money("34.99"), collections: [], tags: [] };
  const variant = (id: number, size: string, amount: string, available = true) => ({ id: `gid://shopify/ProductVariant/${id}`, title: `Black / ${size}`, availableForSale: available, price: money(amount), selectedOptions: [{ name: "Color", value: "Black" }, { name: "Size", value: size }, { name: "Gender Style", value: "Unisex" }] });
  const options = [{ id: "c", name: "Color", values: ["Black"] }, { id: "s", name: "Size", values: ["S", "2XL"] }, { id: "g", name: "Gender Style", values: ["Unisex"] }];

  const group = productJsonLd({ ...base, options, variants: [variant(1, "S", "34.99"), variant(2, "2XL", "38.99", false)] } as never, "https://shop.test/products/tee", "Shop") as Record<string, unknown>;
  assert.equal(group["@type"], "ProductGroup");
  assert.deepEqual(group.variesBy, ["https://schema.org/size"]);
  const variants = group.hasVariant as { "@id": string; sku: string; offers: { "@type": string; price: number; availability: string; url: string }; size: string; audience?: { suggestedGender: string } }[];
  assert.equal(variants.length, 2);
  assert.ok(variants.every((v) => v.offers["@type"] === "Offer"));
  assert.deepEqual(variants.map((v) => [v.size, v.offers.price, v.offers.availability.split("/").pop(), v.offers.url]), [
    ["S", 34.99, "InStock", "https://shop.test/products/tee?variant=1"],
    ["2XL", 38.99, "OutOfStock", "https://shop.test/products/tee?variant=2"],
  ]);
  assert.equal(variants[0].audience?.suggestedGender, "unisex");
  assert.deepEqual(variants.map((v) => v.sku), ["1", "2"]);
  assert.equal(new Set(variants.map((v) => v["@id"])).size, 2, "each variant has its own @id");
  assert.ok(variants.every((v) => !("suggestedGender" in v)), "gender is only inside audience");
  assert.doesNotMatch(JSON.stringify(group), /AggregateOffer/);

  const single = productJsonLd({ ...base, options: [{ id: "t", name: "Title", values: ["Default Title"] }], variants: [variant(3, "One", "29.99")] } as never, "https://shop.test/products/hat", "Shop") as Record<string, unknown>;
  assert.equal(single["@type"], "Product");
  assert.equal((single.offers as { price: number }).price, 29.99);
});
