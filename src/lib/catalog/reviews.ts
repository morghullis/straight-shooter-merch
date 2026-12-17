/**
 * Customer reviews from Judge.me, in two places in Shopify:
 *
 * - every product: `reviews.rating` + `reviews.rating_count` (Shopify's standard rating fields,
 *   which Judge.me fills), for the stars on cards;
 * - the store: `custom.reviews` (JSON), the short list the site shows: the store's latest reviews
 *   (home page) and each product's totals, star breakdown and latest reviews (product page). Copied
 *   from Judge.me's own fields by tools/pipeline/reviews-sync.mjs, with only what the site shows
 *   (the reviewer as "First L."). Judge.me's fields stay unreadable by the storefront.
 *
 * Parsed defensively: a field in another shape gives no reviews, never a broken page.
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

export interface ReviewData {
  store: ReviewSummary | null;
  /** By product handle; only products with reviews. */
  products: Record<string, ProductReviews>;
}

/** The format of `custom.reviews` this site reads (`REVIEWS_VERSION` in tools/pipeline/lib/reviews.mjs). */
const VERSION = 1;
const HANDLE = /^[a-z0-9][a-z0-9-]*$/;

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

function parseReview(raw: unknown): Review | null {
  if (!isObject(raw)) return null;
  const rating = Math.round(number(raw.rating));
  const id = text(raw.id);
  const body = text(raw.body);
  if (!id || !body || rating < 1 || rating > 5) return null;

  const author = text(raw.author) || "Anonymous";
  const p = isObject(raw.product) ? raw.product : null;
  const handle = text(p?.handle);
  const image = text(p?.image);
  return {
    id,
    rating,
    body,
    author,
    initial: author === "Anonymous" ? "?" : author.charAt(0).toUpperCase(),
    verified: raw.verified === true,
    date: text(raw.date),
    product:
      p && HANDLE.test(handle)
        ? { handle, title: text(p.title), image: image.startsWith("https://cdn.shopify.com/") ? image : null }
        : null,
  };
}

const reviewsIn = (list: unknown) => (Array.isArray(list) ? list.map(parseReview).filter((r): r is Review => r !== null) : []);

/** The store's `custom.reviews` field: the store's latest reviews and each product's. */
export function parseReviewData(value: string | null | undefined): ReviewData | null {
  const data = parseObject(value);
  if (!data || data.version !== VERSION) return null;

  const s = isObject(data.store) ? data.store : null;
  const storeReviews = reviewsIn(s?.reviews);
  const storeCount = Math.round(number(s?.count));
  const storeAverage = Math.min(5, number(s?.average));
  const store = storeReviews.length && storeCount > 0 && storeAverage > 0 ? { average: storeAverage, count: storeCount, reviews: storeReviews } : null;

  const products: Record<string, ProductReviews> = {};
  for (const [handle, raw] of Object.entries(isObject(data.products) ? data.products : {})) {
    if (!HANDLE.test(handle) || !isObject(raw)) continue;
    const count = Math.round(number(raw.count));
    const average = Math.min(5, number(raw.average));
    if (count <= 0 || average <= 0) continue;
    const counts = Array.isArray(raw.breakdown) ? raw.breakdown : [];
    products[handle] = {
      average,
      count,
      breakdown: [5, 4, 3, 2, 1].map((stars, i) => ({ stars, count: Math.max(0, Math.round(number(counts[i]))) })),
      reviews: reviewsIn(raw.reviews),
    };
  }
  return { store, products };
}

/** A product's rating from Shopify's standard fields (`reviews.rating` is JSON: `{"value":"4.5",...}`). */
export function parseRating(rating: string | null | undefined, count: string | null | undefined): Rating | null {
  const n = Math.round(number(count));
  const value = number(parseObject(rating)?.value);
  return n > 0 && value > 0 ? { value: Math.min(5, value), count: n } : null;
}

/** "4.8", "5.0": one decimal, as review sites show an average. */
export const formatRating = (value: number) => (Math.round(value * 10) / 10).toFixed(1);
