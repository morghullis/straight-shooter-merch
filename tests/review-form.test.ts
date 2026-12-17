import assert from "node:assert/strict";
import { test } from "node:test";

import { BODY_MAX, cleanReview, judgeMePayload } from "../src/lib/reviews/submit";

const ok = {
  rating: "5",
  title: "  Fits   great ",
  body: "Wore it to the game.\r\n\r\n\r\n\r\nWashed it twice, the print holds.",
  name: "Dana Rivera",
  email: " Dana@Example.com",
};

test("a review is cleaned: stars as a number, tidy words, email in lower case", () => {
  const review = cleanReview(ok);
  assert.deepEqual(review, {
    rating: 5,
    title: "Fits great",
    body: "Wore it to the game.\n\nWashed it twice, the print holds.",
    name: "Dana Rivera",
    email: "dana@example.com",
  });
});

test("each field that is wrong is named", () => {
  for (const rating of [undefined, "", "0", "6", "4.5", "five"]) assert.deepEqual(cleanReview({ ...ok, rating }), { wrong: "rating" });
  assert.deepEqual(cleanReview({ ...ok, title: "x".repeat(101) }), { wrong: "title" });
  assert.deepEqual(cleanReview({ ...ok, title: "Buy at www.spam.example" }), { wrong: "title" });
  assert.deepEqual(cleanReview({ ...ok, body: "Great" }), { wrong: "body" });
  assert.deepEqual(cleanReview({ ...ok, body: "x".repeat(BODY_MAX + 1) }), { wrong: "body" });
  for (const body of ["Love it! Cheap ones at https://spam.example", "Great hoodie, see www.spam.example", "Get yours at cheapmerch.shop today"])
    assert.deepEqual(cleanReview({ ...ok, body }), { wrong: "body" }, body);
  assert.deepEqual(cleanReview({ ...ok, name: "" }), { wrong: "name" });
  assert.deepEqual(cleanReview({ ...ok, email: "dana@" }), { wrong: "email" });
});

test("ordinary words with dots are not links", () => {
  const review = cleanReview({ ...ok, body: "Fits true to size. Ordered an L... perfect. 10/10 would buy again." });
  assert.ok(!("wrong" in review));
});

test("no headline is fine", () => {
  const review = cleanReview({ ...ok, title: "" });
  assert.ok(!("wrong" in review));
  assert.equal(review.title, "");
});

test("Judge.me gets the product's number and the name as first name and last initial", () => {
  const review = cleanReview({ ...ok, title: "" });
  assert.ok(!("wrong" in review));
  const payload = judgeMePayload(review, "example.myshopify.com", "8123456789");
  assert.deepEqual(payload, {
    shop_domain: "example.myshopify.com",
    platform: "shopify",
    id: 8123456789,
    name: "Dana Rivera",
    email: "dana@example.com",
    rating: 5,
    title: undefined,
    body: "Wore it to the game.\n\nWashed it twice, the print holds.",
    reviewer_name_format: "last_initial",
  });
  // An empty headline is left out of what is sent.
  assert.equal(JSON.stringify(payload).includes('"title"'), false);
});
