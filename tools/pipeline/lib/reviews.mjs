// Turns Judge.me's review fields (read with the Admin API) into the short list the site shows, for the
// store's own field `custom.reviews`. Only what the site displays is copied: stars, words, the
// reviewer as "First L.", whether Judge.me matched an order, the date and the product. Full names,
// locations, avatars and email hashes stay in Judge.me's fields, which the storefront cannot read.

/** Format of `custom.reviews`; the site ignores a field with another number. */
export const REVIEWS_VERSION = 1;
/** Latest store-wide reviews kept (the home page shows the best five of them). */
export const STORE_KEEP = 12;
/** Latest reviews kept per product (the product page shows six). */
export const PRODUCT_KEEP = 6;
/** Longest review text kept, in characters. */
export const BODY_MAX = 1500;

const isObject = (v) => typeof v === "object" && v !== null && !Array.isArray(v);
const text = (v) => (typeof v === "string" ? v.trim() : "");

function number(v) {
  const n = typeof v === "number" ? v : typeof v === "string" ? Number.parseFloat(v) : Number.NaN;
  return Number.isFinite(n) ? n : 0;
}

function parse(value) {
  if (!value) return null;
  try {
    const parsed = JSON.parse(value);
    return isObject(parsed) ? parsed : null;
  } catch {
    return null;
  }
}

/** "Darren Purnell" → "Darren P."; "CHERYL" → "Cheryl"; a reviewer who chose to stay anonymous → "Anonymous". */
export function reviewerName(name, anonymous = false) {
  const words = String(name ?? "").trim().split(/\s+/).filter(Boolean);
  if (anonymous || !words.length) return "Anonymous";
  // A name typed all in capitals or all in lower case is shown capitalised; one with its own mix is kept.
  const tidy = (w) => (w === w.toUpperCase() || w === w.toLowerCase() ? w.charAt(0).toUpperCase() + w.slice(1).toLowerCase() : w);
  const first = tidy(words[0]);
  return words.length > 1 ? `${first} ${words[words.length - 1].charAt(0).toUpperCase()}.` : first;
}

/** The product handle in a Judge.me product link ("/products/hoodie" → "hoodie"); null for the store. */
function handleOf(url) {
  const match = /^\/products\/([a-z0-9][a-z0-9-]*)\/?(?:[?#].*)?$/i.exec(url);
  return match ? match[1].toLowerCase() : null;
}

const cdnImage = (url) => (url.startsWith("https://cdn.shopify.com/") ? url : null);

/** One Judge.me review, narrowed; null when it has no id, no words or no 1–5 rating. */
export function narrowReview(raw, fallbackProduct = null) {
  if (!isObject(raw)) return null;
  const rating = Math.round(number(raw.rating));
  const body = text(raw.body).slice(0, BODY_MAX);
  const id = text(raw.uuid);
  if (!id || !body || rating < 1 || rating > 5) return null;

  const handle = raw.is_shop_review === true ? null : handleOf(text(raw.product_url));
  const product = handle
    ? { handle, title: text(raw.product_title), image: cdnImage(text(raw.product_pictures_url)) }
    : raw.is_shop_review === true
      ? null
      : fallbackProduct;
  return {
    id,
    rating,
    body,
    author: reviewerName(raw.reviewer_name, raw.is_anonymous_reviewer === true),
    verified: raw.verified_buyer === true,
    date: text(raw.created_at),
    product,
  };
}

/** Newest first, by the moment (Judge.me's dates may carry different time zones); undated ones last. */
const time = (iso) => {
  const t = Date.parse(iso);
  return Number.isFinite(t) ? t : 0;
};
const newestFirst = (a, b) => time(b.date) - time(a.date);

function reviewsIn(list, fallbackProduct) {
  const reviews = isObject(list) && Array.isArray(list.reviews) ? list.reviews : Array.isArray(list) ? list : [];
  return reviews.map((r) => narrowReview(r, fallbackProduct)).filter(Boolean).sort(newestFirst);
}

/**
 * The value of `custom.reviews` from the store's `judgeme.reviews_grid` and each product's
 * `judgeme.review_widget_data` (`products`: `{ handle, title, widget }`, widget = the field's value).
 */
export function buildReviewData({ grid, products }) {
  const store = parse(grid);
  const storeReviews = store ? reviewsIn(store.all_reviews, null) : [];
  const storeCount = Math.round(number(store?.number_of_reviews));
  const storeAverage = number(store?.average_rating);

  /** @type {Record<string, { average: number, count: number, breakdown: number[], reviews: any[] }>} */
  const byHandle = {};
  for (const p of products) {
    const data = parse(p.widget);
    const count = Math.round(number(data?.number_of_reviews));
    const average = number(data?.average_rating);
    if (!data || !count || average <= 0) continue;
    const image = cdnImage(text(data.image_url));
    const histogram = Array.isArray(data.histogram) ? data.histogram.filter(isObject) : [];
    byHandle[p.handle] = {
      average: Math.round(average * 100) / 100,
      count,
      // Reviews with 5, 4, 3, 2 and 1 stars.
      breakdown: [5, 4, 3, 2, 1].map((stars) => Math.round(number(histogram.find((h) => number(h.rating) === stars)?.frequency))),
      reviews: reviewsIn(data.reviews, { handle: p.handle, title: p.title, image }).slice(0, PRODUCT_KEEP),
    };
  }

  return {
    version: REVIEWS_VERSION,
    store:
      storeReviews.length && storeCount && storeAverage > 0
        ? { average: Math.round(storeAverage * 100) / 100, count: storeCount, reviews: storeReviews.slice(0, STORE_KEEP) }
        : null,
    products: byHandle,
  };
}
