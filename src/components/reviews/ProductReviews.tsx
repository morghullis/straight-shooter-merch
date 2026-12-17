import { Reveal } from "@/components/motion/Reveal";
import { Carousel } from "@/components/ui/Carousel";
import { copy } from "@/config/copy";
import type { ProductReviews as Reviews } from "@/lib/catalog";

import { RatingSummary } from "./RatingSummary";
import { ReviewCard } from "./ReviewCard";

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

/**
 * The product's reviews under the buy box (the stars by the title jump here): the score and the
 * breakdown on the left, the latest reviews beside them (a swipeable row on phones).
 */
export function ProductReviews({ reviews }: { reviews: Reviews }) {
  const shown = reviews.reviews.slice(0, 6);

  return (
    <section
      id="reviews"
      aria-labelledby="reviews-title"
      className="mx-auto mt-[0.625rem] max-w-(--container) scroll-mt-[calc(var(--header-h)+1rem)] bg-cream px-(--gutter) py-8 text-black sm:px-6 lg:px-10 lg:py-10"
    >
      <div className="grid gap-8 lg:grid-cols-[minmax(0,17.5rem)_minmax(0,1fr)] lg:gap-12">
        <Reveal y={14}>
          <h2
            id="reviews-title"
            className="font-display text-[1.8125rem] leading-none font-extrabold tracking-[-0.045em] [word-spacing:0.08em] uppercase"
          >
            {copy.reviews.productTitle}
          </h2>
          <RatingSummary average={reviews.average} count={reviews.count} tone="light" className="mt-5" />
          <Breakdown breakdown={reviews.breakdown} count={reviews.count} />
          {reviews.count > shown.length && (
            <p className="mt-4 font-nav text-[0.6875rem] tracking-[0.1em] text-black/45 uppercase">{copy.reviews.showing(shown.length, reviews.count)}</p>
          )}
        </Reveal>

        {shown.length > 0 && (
          <Carousel label={copy.reviews.listLabel} gridClassName="md:grid md:grid-cols-2 md:gap-4">
            {shown.map((review, i) => (
              <Reveal as="li" key={review.id} delay={0.06 + i * 0.06} className="w-[80vw] max-w-[22rem] flex-none snap-start md:w-auto md:max-w-none">
                <ReviewCard review={review} tone="light" />
              </Reveal>
            ))}
          </Carousel>
        )}
      </div>
    </section>
  );
}
