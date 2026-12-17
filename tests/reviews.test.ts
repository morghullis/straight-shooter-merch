// Judge.me keeps the reviews in Shopify fields as JSON: these check that the site reads them as
// Judge.me writes them, shows names as "First L.", and gives nothing (not a broken page) for odd data.
import assert from "node:assert/strict";
import { test } from "node:test";

import { formatRating, parseProductReviews, parseRating, parseStoreReviews, reviewerName } from "../src/lib/catalog/reviews";

const review = (extra: Record<string, unknown> = {}) => ({
  uuid: "r-1",
  title: "",
  rating: 5,
  body: "Great hoodie, fits true to size.",
  body_html: "<p>Great hoodie, fits true to size.</p>",
  verified_buyer: true,
  created_at: "2026-12-01T10:00:00.000-05:00",
  reviewer_name: "Jamie Rivera",
  is_anonymous_reviewer: false,
  product_title: "Blasphemous! Hoodie",
  product_url: "/products/hoodie",
  product_pictures_url: "https://cdn.shopify.com/s/files/hoodie.png",
  is_shop_review: false,
  ...extra,
});

const grid = (reviews: unknown[], extra: Record<string, unknown> = {}) =>
  JSON.stringify({
    number_of_reviews: reviews.length,
    average_rating: 4.8,
    all_reviews: { reviews, total_count: reviews.length, total_pages: 1, current_page: 1 },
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

test("the store's reviews: product and store reviews, newest first", () => {
  const summary = parseStoreReviews(
    grid([
      review({ uuid: "old", created_at: "2026-11-01T00:00:00Z" }),
      review({ uuid: "shop", is_shop_review: true, product_url: "/", product_title: "Straight Shooter Shop", created_at: "2026-12-05T00:00:00Z" }),
    ]),
  );
  assert.ok(summary);
  assert.equal(summary.count, 2);
  assert.equal(summary.average, 4.8);
  assert.deepEqual(summary.reviews.map((r) => r.id), ["shop", "old"]);

  const [shop, product] = summary.reviews;
  assert.equal(shop.product, null);
  assert.deepEqual(product.product, { handle: "hoodie", title: "Blasphemous! Hoodie", image: "https://cdn.shopify.com/s/files/hoodie.png" });
  assert.equal(product.author, "Jamie R.");
  assert.equal(product.initial, "J");
  assert.equal(product.verified, true);
});

test("odd or missing data gives no reviews instead of an error", () => {
  assert.equal(parseStoreReviews(null), null);
  assert.equal(parseStoreReviews("not json"), null);
  assert.equal(parseStoreReviews("[]"), null);
  assert.equal(parseStoreReviews(grid([])), null);
  // Reviews without words, an id or a 1–5 rating are left out.
  const summary = parseStoreReviews(grid([review({ body: " " }), review({ uuid: "" }), review({ uuid: "x", rating: 9 }), review({ uuid: "ok" })]));
  assert.deepEqual(summary?.reviews.map((r) => r.id), ["ok"]);
});

test("only Shopify CDN pictures are used, and only product links give a product", () => {
  const summary = parseStoreReviews(
    grid([
      review({ uuid: "a", product_pictures_url: "https://evil.example/x.png" }),
      review({ uuid: "b", product_url: "https://elsewhere.example/products/hoodie" }),
    ]),
  );
  const byId = Object.fromEntries(summary!.reviews.map((r) => [r.id, r]));
  assert.equal(byId.a.product?.image, null);
  assert.equal(byId.b.product, null);
});

test("a product's reviews with the star breakdown", () => {
  const data = JSON.stringify({
    number_of_reviews: 2,
    average_rating: "4.5",
    histogram: [
      { rating: 5, frequency: 1, percentage: 50 },
      { rating: 4, frequency: 1, percentage: 50 },
    ],
    reviews: [review(), review({ uuid: "r-2", rating: 4, product_url: "" })],
  });
  const reviews = parseProductReviews(data, { handle: "hoodie", title: "Blasphemous! Hoodie" });
  assert.ok(reviews);
  assert.equal(reviews.average, 4.5);
  assert.equal(reviews.count, 2);
  assert.deepEqual(reviews.breakdown, [
    { stars: 5, count: 1 },
    { stars: 4, count: 1 },
    { stars: 3, count: 0 },
    { stars: 2, count: 0 },
    { stars: 1, count: 0 },
  ]);
  // A review without its own product link belongs to the product the field is on.
  assert.equal(reviews.reviews.find((r) => r.id === "r-2")?.product?.handle, "hoodie");
  assert.equal(parseProductReviews(JSON.stringify({ number_of_reviews: 0, average_rating: "0" }), { handle: "x", title: "x" }), null);
});

test("Shopify's rating fields", () => {
  assert.deepEqual(parseRating('{"scale_min":"1.0","scale_max":"5.0","value":"4.5"}', "2"), { value: 4.5, count: 2 });
  assert.equal(parseRating('{"value":"5.0"}', "0"), null);
  assert.equal(parseRating(null, "3"), null);
  assert.equal(parseRating("oops", "3"), null);
  assert.equal(formatRating(5), "5.0");
  assert.equal(formatRating(4.75), "4.8");
});
