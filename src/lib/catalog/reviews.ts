/**
 * Customer reviews, as Judge.me keeps them in Shopify's fields:
 *
 * - every product: `reviews.rating` + `reviews.rating_count` (Shopify's standard rating fields,
 *   which Judge.me fills), for the stars on cards;
 * - every product: `judgeme.review_widget_data` (JSON: totals, breakdown and the latest reviews),
 *   for the product page;
 * - the store: `judgeme.reviews_grid` (JSON: the latest reviews of the store and of every product),
 *   for the home page.
 *
 * Judge.me rewrites these fields when a review comes in. The storefront may read the two JSON fields
 * because they have definitions with storefront access (created 2026-12-16). Everything here is
 * parsed defensively: a field Judge.me reshapes gives no reviews, never a broken page.
 */

export interface Rating {
  /** Average, 1 to 5. */
  value: number;
  count: number;
}

export interface Review {
  id: string;
  /** Whole stars, 1 to 5. */
  rating: number;
  /** Plain text, as the customer wrote it. */
  body: string;
  /** How the reviewer is shown: first name and last initial ("Darren P."). */
  author: string;
  initial: string;
  /** Judge.me matched the reviewer to an order. */
  verified: boolean;
  /** ISO date the review was written. */
  date: string;
  /** The product it is about; null for a review of the store itself. */
  product: { handle: string; title: string; image: string | null } | null;
}

export interface ReviewSummary {
  average: number;
  count: number;
  reviews: Review[];
}

export interface ProductReviews extends ReviewSummary {
  /** How many reviews gave each number of stars, 5 down to 1. */
  breakdown: { stars: number; count: number }[];
}

type Json = Record<string, unknown>;

const isObject = (v: unknown): v is Json => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v: unknown) => (typeof v === "string" ? v.trim() : "");

function number(v: unknown): number {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number.parseFloat(v) : Number.NaN;
  return Number.isFinite(n) ? n : 0;
}

/** Parses a JSON field's value; anything that is not an object gives null. */
function parseObject(value: string | null | undefined): Json | null {
  if (!value) return null;
  try {
    const parsed: unknown = JSON.parse(value);
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** "Darren Purnell" → "Darren P."; "CHERYL" → "Cheryl"; a reviewer who chose to stay anonymous → "Anonymous". */
export function reviewerName(name: string, anonymous = false): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (anonymous || !words.length) return "Anonymous";
  // A name typed all in capitals or all in lower case is shown capitalised; one with its own mix is kept.
  const tidy = (w: string) => (w === w.toUpperCase() || w === w.toLowerCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w);
  const first = tidy(words[0]);
  return words.length > 1 ? `${first} ${words[words.length - 1].charAt(0).toUpperCase()}.` : first;
}

/** The product handle in a Judge.me product link ("/products/hoodie" → "hoodie"); null for the store. */
function handleOf(url: string): string | null {
  const match = /^\/products\/([a-z0-9][a-z0-9-]*)\/?(?:[?#].*)?$/i.exec(url);
  return match ? match[1].toLowerCase() : null;
}

function parseReview(raw: unknown): Review | null {
  if (!isObject(raw)) return null;
  const rating = Math.round(number(raw.rating));
  const body = text(raw.body);
  const id = text(raw.uuid);
  if (!id || !body || rating < 1 || rating > 5) return null;

  const author = reviewerName(text(raw.reviewer_name), raw.is_anonymous_reviewer === true);
  const handle = raw.is_shop_review === true ? null : handleOf(text(raw.product_url));
  const image = text(raw.product_pictures_url);
  return {
    id,
    rating,
    body,
    author,
    initial: author === "Anonymous" ? "?" : author.charAt(0),
    verified: raw.verified_buyer === true,
    date: text(raw.created_at),
    product: handle
      ? { handle, title: text(raw.product_title), image: image.startsWith("https://cdn.shopify.com/") ? image : null }
      : null,
  };
}

function reviewsIn(list: unknown): Review[] {
  const reviews = isObject(list) && Array.isArray(list.reviews) ? list.reviews : Array.isArray(list) ? list : [];
  return reviews.map(parseReview).filter((r): r is Review => r !== null);
}

const newestFirst = (a: Review, b: Review) => b.date.localeCompare(a.date);

/** The store's `judgeme.reviews_grid` field: every review (store and products), newest first. */
export function parseStoreReviews(value: string | null | undefined): ReviewSummary | null {
  const grid = parseObject(value);
  if (!grid) return null;
  const reviews = reviewsIn(grid.all_reviews).sort(newestFirst);
  const count = Math.round(number(grid.number_of_reviews)) || reviews.length;
  const average = number(grid.average_rating);
  if (!reviews.length || !count || average <= 0) return null;
  return { average, count, reviews };
}

/** A product's `judgeme.review_widget_data` field: its reviews, totals and star breakdown. */
export function parseProductReviews(value: string | null | undefined, product: { handle: string; title: string }): ProductReviews | null {
  const data = parseObject(value);
  if (!data) return null;
  const reviews = reviewsIn(data.reviews)
    .map((r) => ({ ...r, product: r.product ?? { handle: product.handle, title: product.title, image: null } }))
    .sort(newestFirst);
  const count = Math.round(number(data.number_of_reviews));
  const average = number(data.average_rating);
  if (!count || average <= 0) return null;

  const histogram = Array.isArray(data.histogram) ? data.histogram.filter(isObject) : [];
  const breakdown = [5, 4, 3, 2, 1].map((stars) => ({
    stars,
    count: Math.round(number(histogram.find((h) => number(h.rating) === stars)?.frequency)),
  }));
  return { average, count, reviews, breakdown };
}

/** A product's rating from Shopify's standard fields (`reviews.rating` is JSON: `{"value":"4.5",...}`). */
export function parseRating(rating: string | null | undefined, count: string | null | undefined): Rating | null {
  const n = Math.round(number(count));
  const value = number(parseObject(rating)?.value);
  return n > 0 && value > 0 ? { value: Math.min(5, value), count: n } : null;
}

/** "4.8", "5.0": one decimal, as review sites show an average. */
export const formatRating = (value: number) => (Math.round(value * 10) / 10).toFixed(1);
