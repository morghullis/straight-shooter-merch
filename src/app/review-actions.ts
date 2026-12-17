"use server";

import { headers } from "next/headers";
import { after } from "next/server";

import { copy } from "@/config/copy";
import { getProduct } from "@/lib/catalog";
import { numericId } from "@/lib/catalog/variants";
import { isSafeHandle } from "@/lib/format";
import { dispatchWorkflow } from "@/lib/github-dispatch";
import { allow } from "@/lib/rate-limit";
import { canSendReviews, sendToJudgeMe } from "@/lib/reviews/judgeme";
import { cleanReview, type ReviewField } from "@/lib/reviews/submit";

export type ReviewState =
  | { status: "idle" }
  | { status: "sent" }
  | { status: "error"; field?: ReviewField; message: string };

const HOUR = 3_600_000;
const DAY = 24 * HOUR;

/**
 * A customer's review of a product, sent to Judge.me. Judge.me publishes it by the store's own rules
 * (its settings decide which reviews go live at once); once it is published, the reviews sync copies
 * it for the site (docs/SHOPIFY.md, "Reviews"). The sync is asked to run now, and it waits a moment
 * and looks twice, since Judge.me takes a little while to publish; the site's 10-minute check
 * catches anything later (a review held for approval).
 */
export async function sendReview(_prev: ReviewState, form: FormData): Promise<ReviewState> {
  const t = copy.reviews.form.errors;
  // Honeypot: a box people never see.
  if (form.has("extra")) return { status: "sent" };

  const review = cleanReview({
    rating: form.get("rating"),
    title: form.get("title"),
    body: form.get("body"),
    name: form.get("name"),
    email: form.get("email"),
  });
  if ("wrong" in review) return { status: "error", field: review.wrong, message: t[review.wrong] };

  const handle = form.get("handle");
  const product = typeof handle === "string" && isSafeHandle(handle) ? await getProduct(handle) : null;
  if (!product || !canSendReviews) return { status: "error", message: t.failed };

  const visitor = (await headers()).get("x-nf-client-connection-ip") ?? "unknown";
  if (!(await allow("review-visitor", visitor, 5, HOUR)) || !(await allow("review-all", "all", 200, HOUR))) {
    return { status: "error", message: t.tooMany };
  }
  // One review per person and product a day (two goes, so a failed send can be tried again). A third
  // is dropped quietly: the answer never tells anyone whether an email has reviewed a product.
  if (!(await allow("review-email", `${review.email}:${product.handle}`, 2, DAY))) return { status: "sent" };

  try {
    await sendToJudgeMe(review, numericId(product.id));
  } catch (error) {
    console.error(`[review] ${error instanceof Error ? error.message : error}`);
    return { status: "error", message: t.failed };
  }
  // The sync is asked at most a few times an hour, however many reviews come in (its 10-minute check
  // and hourly run catch the rest).
  after(async () => {
    if (await allow("review-sync", "all", 4, HOUR)) await dispatchWorkflow("reviews-sync", { reason: "review sent" });
  });
  return { status: "sent" };
}
