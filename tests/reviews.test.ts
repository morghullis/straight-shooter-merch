// Judge.me's reviews reach the site through the store's own field `custom.reviews`: the sync
// (tools/pipeline/lib/reviews.mjs) copies only what the site shows, and the site reads that field
// defensively. These check both ends and that they agree.
import assert from "node:assert/strict";
import { test } from "node:test";

import { countsDiffer } from "../netlify/functions/reviews-sync.mjs";
import { formatRating, parseRating, parseReviewData } from "../src/lib/catalog/reviews";
import { buildReviewData, reviewerName, STORE_KEEP } from "../tools/pipeline/lib/reviews.mjs";

// A review as Judge.me writes it, with the fields the site must never copy.
const judgeMe = (extra: Record<string, unknown> = {}) => ({
  uuid: "r-1",
  title: "",
  rating: 5,
  body: "Great hoodie, fits true to size.",
  body_html: "<p>Great hoodie, fits true to size.</p>",
  verified_buyer: true,
  created_at: "2026-12-01T10:00:00.000-05:00",
  reviewer_name: "Jamie Rivera",
  is_anonymous_reviewer: false,
  location: "Philadelphia, PA",
  location_country: "United States",
  gravatar_hash: "0123456789abcdef0123456789abcdef",
  avatar_image_url: "https://example.com/a.png",
  product_title: "Blasphemous! Hoodie",
  product_url: "/products/hoodie",
  product_pictures_url: "https://cdn.shopify.com/s/files/hoodie.png",
  is_shop_review: false,
  ...extra,
});

const grid = (reviews: unknown[], extra: Record<string, unknown> = {}) =>
  JSON.stringify({ number_of_reviews: reviews.length, average_rating: 4.8, all_reviews: { reviews, total_count: reviews.length }, ...extra });

const widget = (reviews: unknown[], extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    number_of_reviews: reviews.length,
    average_rating: "4.50",
    image_url: "https://cdn.shopify.com/s/files/hoodie-1.png",
    histogram: [
      { rating: 5, frequency: 1, percentage: 50 },
      { rating: 4, frequency: 1, percentage: 50 },
    ],
    reviews,
    ...extra,
  });

test("names are shown as first name and last initial", () => {
  assert.equal(reviewerName("Jamie Rivera"), "Jamie R.");
  assert.equal(reviewerName("  jamie   de la rivera "), "Jamie R.");
  assert.equal(reviewerName("CHERYL"), "Cheryl");
  assert.equal(reviewerName("McKenzie Stone"), "McKenzie S.");
  assert.equal(reviewerName("Jamie Rivera", true), "Anonymous");
  assert.equal(reviewerName(""), "Anonymous");
});

test("the sync copies only what the site shows", () => {
  const data = buildReviewData({
    grid: grid([judgeMe()]),
    products: [{ handle: "hoodie", title: "Blasphemous! Hoodie", widget: widget([judgeMe(), judgeMe({ uuid: "r-2", rating: 4, product_url: "" })]) }],
  });
  const text = JSON.stringify(data);
  for (const secret of ["Rivera", "Philadelphia", "United States", "0123456789abcdef", "example.com", "<p>"]) {
    assert.ok(!text.includes(secret), `${secret} must not be copied`);
  }
  assert.deepEqual(data.store?.reviews[0], {
    id: "r-1",
    rating: 5,
    body: "Great hoodie, fits true to size.",
    author: "Jamie R.",
    verified: true,
    date: "2026-12-01T10:00:00.000-05:00",
    product: { handle: "hoodie", title: "Blasphemous! Hoodie", image: "https://cdn.shopify.com/s/files/hoodie.png" },
  });
  const hoodie = data.products.hoodie;
  assert.equal(hoodie.average, 4.5);
  assert.equal(hoodie.count, 2);
  assert.deepEqual(hoodie.breakdown, [1, 1, 0, 0, 0]);
  // A review without its own product link belongs to the product the field is on.
  assert.equal(hoodie.reviews.find((r: { id: string }) => r.id === "r-2")?.product?.handle, "hoodie");
});

test("the sync: store reviews, newest first, odd reviews left out, a cap on how many", () => {
  const data = buildReviewData({
    grid: grid([
      judgeMe({ uuid: "old", created_at: "2026-11-01T00:00:00Z" }),
      judgeMe({ uuid: "shop", is_shop_review: true, product_url: "/", created_at: "2026-12-05T00:00:00Z" }),
      judgeMe({ uuid: "empty", body: " " }),
      judgeMe({ uuid: "", created_at: "2026-12-09T00:00:00Z" }),
      judgeMe({ uuid: "nine", rating: 9 }),
      judgeMe({ uuid: "elsewhere", product_url: "https://elsewhere.example/products/hoodie", product_pictures_url: "https://evil.example/x.png" }),
    ]),
    products: [],
  });
  assert.deepEqual(data.store?.reviews.map((r: { id: string }) => r.id), ["shop", "elsewhere", "old"]);
  assert.equal(data.store?.reviews[0].product, null);
  assert.equal(data.store?.reviews[1].product, null);

  const many = buildReviewData({ grid: grid(Array.from({ length: 30 }, (_, i) => judgeMe({ uuid: `r${i}` }))), products: [] });
  assert.equal(many.store?.reviews.length, STORE_KEEP);
  assert.equal(many.store?.count, 30);

  // Nothing to show: no store reviews, no products.
  assert.deepEqual(buildReviewData({ grid: null, products: [{ handle: "x", title: "X", widget: null }] }), { version: 1, store: null, products: {} });
});

test("the site reads what the sync writes", () => {
  const written = buildReviewData({
    grid: grid([judgeMe(), judgeMe({ uuid: "shop", is_shop_review: true, product_url: "/", reviewer_name: "cheryl" })]),
    products: [{ handle: "hoodie", title: "Blasphemous! Hoodie", widget: widget([judgeMe()]) }],
  });
  const data = parseReviewData(JSON.stringify(written));
  assert.ok(data?.store);
  assert.equal(data.store.average, 4.8);
  assert.equal(data.store.count, 2);
  const shop = data.store.reviews.find((r) => r.id === "shop");
  assert.equal(shop?.product, null);
  assert.equal(shop?.author, "Cheryl");
  assert.equal(shop?.initial, "C");
  assert.deepEqual(data.products.hoodie.breakdown, [
    { stars: 5, count: 1 },
    { stars: 4, count: 1 },
    { stars: 3, count: 0 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ]);
  assert.equal(data.products.hoodie.reviews[0].author, "Jamie R.");
});

test("the site gives no reviews, not an error, for odd data", () => {
  assert.equal(parseReviewData(null), null);
  assert.equal(parseReviewData("not json"), null);
  assert.equal(parseReviewData("[]"), null);
  assert.equal(parseReviewData(JSON.stringify({ version: 2, store: null, products: {} })), null);
  const data = parseReviewData(
    JSON.stringify({
      version: 1,
      store: { average: 9, count: 1, reviews: [{ id: "a", rating: 5, body: "ok", author: "", product: { handle: "../x", title: "X", image: "https://evil.example/x.png" } }] },
      products: { "Bad Handle": { average: 5, count: 1, reviews: [] }, hoodie: { average: 5, count: 0, reviews: [] }, hat: { average: 4, count: 1, breakdown: "x", reviews: [{ id: "b" }] } },
    }),
  );
  assert.equal(data?.store?.average, 5);
  assert.equal(data?.store?.reviews[0].author, "Anonymous");
  assert.equal(data?.store?.reviews[0].product, null);
  assert.deepEqual(Object.keys(data?.products ?? {}), ["hat"]);
  assert.deepEqual(data?.products.hat.reviews, []);
  assert.deepEqual(data?.products.hat.breakdown.map((b) => b.count), [0, 0, 0, 0, 0]);
});

test("Shopify's rating fields", () => {
  assert.deepEqual(parseRating('{"scale_min":"1.0","scale_max":"5.0","value":"4.5"}', "2"), { value: 4.5, count: 2 });
  assert.equal(parseRating('{"value":"5.0"}', "0"), null);
  assert.equal(parseRating(null, "3"), null);
  assert.equal(parseRating("oops", "3"), null);
  assert.equal(formatRating(5), "5.0");
  assert.equal(formatRating(4.75), "4.8");
});

test("the scheduled check asks for a sync only when a product's count changed", () => {
  const shown = JSON.stringify({ version: 1, store: null, products: { hoodie: { average: 5, count: 2, breakdown: [], reviews: [] } } });
  const counts = (hoodie: string | null, tee: string | null, value: string | null = shown) => ({
    products: { nodes: [{ handle: "hoodie", ratingCount: hoodie === null ? null : { value: hoodie } }, { handle: "tee", ratingCount: tee === null ? null : { value: tee } }] },
    shop: { reviews: value === null ? null : { value } },
  });
  assert.equal(countsDiffer(counts("2", null)), false);
  assert.equal(countsDiffer(counts("2", "0")), false);
  assert.equal(countsDiffer(counts("3", null)), true);
  assert.equal(countsDiffer(counts("2", "1")), true);
  // The site's field missing or unreadable: sync.
  assert.equal(countsDiffer(counts("2", null, null)), true);
  assert.equal(countsDiffer(counts("2", null, "oops")), true);
});

test("the sync orders reviews by the moment, whatever their time zone", () => {
  const data = buildReviewData({
    grid: grid([
      judgeMe({ uuid: "utc-earlier", created_at: "2026-12-01T14:00:00Z" }),
      judgeMe({ uuid: "eastern-later", created_at: "2026-12-01T10:00:00-05:00" }),
      judgeMe({ uuid: "undated", created_at: "" }),
    ]),
    products: [],
  });
  assert.deepEqual(data.store?.reviews.map((r: { id: string }) => r.id), ["eastern-later", "utc-earlier", "undated"]);
});
