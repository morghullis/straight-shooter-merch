// Copies the Judge.me reviews the site shows into the store's field `custom.reviews` (see
// lib/reviews.mjs for what is kept). Writes only when something changed. Safe to run any time.
//
//   node reviews-sync.mjs            sync
//   node reviews-sync.mjs --dry-run  print what would be written, write nothing
//
// Run by .github/workflows/reviews-sync.yml, which the site's scheduled function starts when the
// review counts change (netlify/functions/reviews-sync.mts) and once an hour.
import { loadEnvFile } from "./lib/env.mjs";
import { buildReviewData } from "./lib/reviews.mjs";
import { check, gql } from "./lib/shopify.mjs";

loadEnvFile();
const dryRun = process.argv.includes("--dry-run");

const shop = (
  await gql(`{
    shop {
      id
      grid: metafield(namespace: "judgeme", key: "reviews_grid") { value }
      current: metafield(namespace: "custom", key: "reviews") { value }
    }
  }`)
).shop;

// Every active product: Judge.me's field on each (empty for products without reviews).
const products = [];
for (let after = null; ; ) {
  const page = (
    await gql(
      `query($after: String) {
        products(first: 100, after: $after, query: "status:active") {
          pageInfo { hasNextPage endCursor }
          nodes { handle title widget: metafield(namespace: "judgeme", key: "review_widget_data") { value } }
        }
      }`,
      { after },
    )
  ).products;
  products.push(...page.nodes.map((n) => ({ handle: n.handle, title: n.title, widget: n.widget?.value ?? null })));
  if (!page.pageInfo.hasNextPage) break;
  after = page.pageInfo.endCursor;
}

const data = buildReviewData({ grid: shop.grid?.value ?? null, products });
const value = JSON.stringify(data);
const summary = `store ${data.store ? `${data.store.average} from ${data.store.count} (${data.store.reviews.length} kept)` : "none"}, ${Object.keys(data.products).length} products with reviews`;

if (shop.current?.value === value) {
  console.log(`unchanged: ${summary}`);
} else if (dryRun) {
  console.log(`would write: ${summary}`);
  console.log(JSON.stringify(data, null, 2));
} else {
  const res = await gql(
    `mutation($m: [MetafieldsSetInput!]!) { metafieldsSet(metafields: $m) { metafields { id } userErrors { field message } } }`,
    { m: [{ ownerId: shop.id, namespace: "custom", key: "reviews", type: "json", value }] },
  );
  check(res.metafieldsSet, "write custom.reviews");
  console.log(`written: ${summary}`);
}
