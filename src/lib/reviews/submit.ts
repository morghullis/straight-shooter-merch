/**
 * The review form's rules, without any network: what a review may hold and how it is sent to
 * Judge.me (POST https://judge.me/api/v1/reviews, which needs no token). Pure, tested in
 * tests/review-form.test.ts.
 */
import { cleanLead } from "../coupon/code";

/** The review form's place on a product page: links to `#write-review` open it. */
export const WRITE_REVIEW_ID = "write-review";

export const JUDGEME_REVIEWS_URL = "https://judge.me/api/v1/reviews";
export const BODY_MIN = 10;
export const BODY_MAX = 2000;
export const TITLE_MAX = 100;

export type ReviewField = "rating" | "title" | "body" | "name" | "email";

export interface NewReview {
  /** Whole stars, 1 to 5. */
  rating: number;
  title: string;
  body: string;
  name: string;
  email: string;
}

/** A web address: reviews may not carry links. */
const LINK = /https?:|www\.|\b[a-z0-9-]+\.(?:com|net|org|io|co|ru|xyz|info|biz|shop|store|link|click)\b/i;

/** Line breaks stay; other control characters go; runs of blank lines shrink to one. */
const tidy = (v: unknown) =>
  typeof v === "string"
    ? v
        .replace(/\r\n?/g, "\n")
        .replace(/[^\P{C}\n]/gu, "")
        .replace(/\n{3,}/g, "\n\n")
        .trim()
    : "";

/** The form's fields, cleaned; or which one is wrong. */
export function cleanReview(input: { rating: unknown; title: unknown; body: unknown; name: unknown; email: unknown }): NewReview | { wrong: ReviewField } {
  const rating = typeof input.rating === "string" && /^[1-5]$/.test(input.rating.trim()) ? Number(input.rating.trim()) : 0;
  if (!rating) return { wrong: "rating" };
  const title = tidy(input.title).replace(/\s+/g, " ");
  if (title.length > TITLE_MAX || LINK.test(title)) return { wrong: "title" };
  // No links in the words: reviews are where spam would show up.
  const body = tidy(input.body);
  if (body.length < BODY_MIN || body.length > BODY_MAX || LINK.test(body)) return { wrong: "body" };
  const lead = cleanLead({ name: input.name, email: input.email });
  if ("wrong" in lead) return lead;
  return { rating, title, body, ...lead };
}

/**
 * What Judge.me's create-review endpoint takes. The product is Shopify's numeric id; the name is
 * published as first name and last initial, the way the site shows every reviewer. Judge.me keeps
 * the email to itself (it never shows on the site).
 */
export function judgeMePayload(review: NewReview, shopDomain: string, productId: string) {
  return {
    shop_domain: shopDomain,
    platform: "shopify",
    id: Number(productId),
    name: review.name,
    email: review.email,
    rating: review.rating,
    title: review.title || undefined,
    body: review.body,
    reviewer_name_format: "last_initial",
  };
}
