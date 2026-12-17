import "server-only";

import { JUDGEME_REVIEWS_URL, judgeMePayload, type NewReview } from "./submit";

/** Whether reviews can be sent: Judge.me knows the store by its Shopify name (never shown to shoppers). */
export const canSendReviews = Boolean(process.env.SHOPIFY_STORE_DOMAIN);

async function post(body: unknown) {
  const res = await fetch(JUDGEME_REVIEWS_URL, {
    method: "POST",
    headers: { "Content-Type": "application/json", Accept: "application/json" },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`Judge.me answered ${res.status}`);
}

/**
 * Sends a review of a product (Shopify's numeric id) to Judge.me. Tried once more when Judge.me
 * refused or could not be reached; not after a timeout, when it may have the review already (Judge.me
 * has no way to drop a repeat). Throws when it did not get through.
 */
export async function sendToJudgeMe(review: NewReview, productId: string): Promise<void> {
  const shopDomain = process.env.SHOPIFY_STORE_DOMAIN;
  if (!shopDomain) throw new Error("SHOPIFY_STORE_DOMAIN is not set");
  const payload = judgeMePayload(review, shopDomain, productId);
  try {
    await post(payload);
  } catch (error) {
    const timedOut = error instanceof Error && (error.name === "TimeoutError" || error.name === "AbortError");
    if (timedOut) throw error;
    await new Promise((r) => setTimeout(r, 1200));
    await post(payload);
  }
}
