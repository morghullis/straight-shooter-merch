import { Reveal } from "@/components/motion/Reveal";
import { Carousel } from "@/components/ui/Carousel";
import { Stars } from "@/components/ui/Stars";
import { copy } from "@/config/copy";
import type { ProductReviews as Reviews, Rating } from "@/lib/catalog";

import { RatingSummary } from "./RatingSummary";
import { ReviewCard } from "./ReviewCard";
import { ReviewForm } from "./ReviewForm";

/** How many reviews give each number of stars, as bars (the widest is the most common). */
function Breakdown({ breakdown, count }: Pick<Reviews, "breakdown" | "count">) {
  return (
    <ul aria-label={copy.reviews.breakdownLabel} className="mt-5 w-full max-w-[20rem] space-y-1.5">
      {breakdown.map(({ stars, count: n }) => (
        <li key={stars} className="flex items-center gap-2.5 font-nav text-[0.75rem] font-semibold tracking-[0.08em] text-black/60">
          <span className="sr-only">{copy.reviews.starsRow(stars, n)}</span>
          <span aria-hidden="true" className="w-6 flex-none tabular-nums">
            {stars}
            <span className="text-gold-soft">★</span>
          </span>
          <span aria-hidden="true" className="h-[0.4375rem] flex-1 overflow-hidden rounded-full bg-black/[0.07]">
            <span className="block h-full rounded-full bg-gold" style={{ width: `${count ? (n / count) * 100 : 0}%` }} />
          </span>
          <span aria-hidden="true" className="w-5 flex-none text-right tabular-nums">
            {n}
          </span>
        </li>
      ))}
    </ul>
  );
}

/** No reviews yet: empty stars and an invitation to be the first. */
function NoReviews({ title }: { title: string }) {
  return (
    <div className="mt-5 max-w-[22rem] rounded-[0.375rem] border border-black/[0.07] bg-white px-5 py-4">
      <Stars value={0} decorative className="text-[1.375rem]" trackClassName="text-black/12" />
      <p className="mt-2 font-nav text-[0.75rem] font-semibold tracking-[0.12em] text-black/70 uppercase">{copy.reviews.emptyTitle}</p>
      <p className="mt-1 text-[0.875rem] leading-relaxed text-black/60">{copy.reviews.emptyText(title)}</p>
    </div>
  );
}

/**
 * The product's reviews under the buy box (the stars by the title jump here): the score and the
 * breakdown on the left, the latest reviews beside them (a swipeable row on phones), and "Write a
 * review", which opens the form across the section. With no reviews yet it invites the first one.
 * `rating` (Shopify's own fields) stands in for the score until the reviews sync has copied a new
 * product's reviews.
 */
export function ProductReviews({ reviews, rating, product }: { reviews: Reviews | null; rating: Rating | null; product: { handle: string; title: string } }) {
  const shown = reviews?.reviews.slice(0, 6) ?? [];
  const score = reviews ? { value: reviews.average, count: reviews.count } : rating;

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-title"
      className="mx-auto mt-[0.625rem] max-w-(--container) scroll-mt-[calc(var(--header-h)+1rem)] bg-cream px-(--gutter) py-8 text-black sm:px-6 lg:px-10 lg:py-10"
    >
      <div className="grid gap-x-12 gap-y-8 lg:grid-cols-[minmax(0,17.5rem)_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <Reveal y={14} className="lg:col-start-1">
          <h2
            id="reviews-title"
            className="font-display text-[1.8125rem] leading-none font-extrabold tracking-[-0.045em] [word-spacing:0.08em] uppercase"
          >
            {copy.reviews.productTitle}
          </h2>
          {score ? <RatingSummary average={score.value} count={score.count} tone="light" className="mt-5" /> : <NoReviews title={product.title} />}
          {reviews && <Breakdown breakdown={reviews.breakdown} count={reviews.count} />}
          {reviews && reviews.count > shown.length && (
            <p className="mt-4 font-nav text-[0.6875rem] tracking-[0.1em] text-black/45 uppercase">{copy.reviews.showing(shown.length, reviews.count)}</p>
          )}
        </Reveal>

        {shown.length > 0 && (
          <div className="min-w-0 lg:col-start-2 lg:row-span-2 lg:row-start-1">
            <Carousel label={copy.reviews.listLabel} gridClassName="md:grid md:grid-cols-2 md:gap-4">
              {shown.map((review, i) => (
                <Reveal as="li" key={review.id} delay={0.06 + i * 0.06} className="w-[80vw] max-w-[22rem] flex-none snap-start md:w-auto md:max-w-none">
                  <ReviewCard review={review} tone="light" />
                </Reveal>
              ))}
            </Carousel>
          </div>
        )}

        <ReviewForm handle={product.handle} title={product.title} />
      </div>
    </section>
  );
}
