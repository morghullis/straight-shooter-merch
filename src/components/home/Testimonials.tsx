import { Reveal } from "@/components/motion/Reveal";
import { RatingSummary } from "@/components/reviews/RatingSummary";
import { ReviewCard } from "@/components/reviews/ReviewCard";
import { textureStyle } from "@/components/ui/Art";
import { Carousel } from "@/components/ui/Carousel";
import { Tape } from "@/components/ui/Tape";
import { copy } from "@/config/copy";
import { home } from "@/config/site";
import { getProducts, getStoreReviews, type Review } from "@/lib/catalog";
import { cn } from "@/lib/cn";

/**
 * The reviews the home page shows: the latest best-rated ones (`home.reviews.minStars` and up) of
 * the store or of a product on the site (the list comes newest first), with the one that has the
 * most to say first among them (it gets the big card). The score next to the title counts every review.
 */
function pick(reviews: Review[], onSite: Set<string>): Review[] {
  const latest = reviews
    .filter((r) => r.rating >= home.reviews.minStars && (!r.product || onSite.has(r.product.handle)))
    .slice(0, home.reviews.count);
  if (!latest.length) return [];
  const lead = latest.reduce((a, b) => (b.body.length > a.body.length ? b : a));
  return [lead, ...latest.filter((r) => r !== lead)];
}

/**
 * "The Fans Have Spoken": real customer reviews from Judge.me on the studio wall, the overall score
 * as a scoreboard. Desktop: a big lead card and four beside it; tablets: two columns; phones: a
 * swipeable row. Left out when the store has no reviews yet.
 */
export async function Testimonials() {
  const [summary, products] = await Promise.all([getStoreReviews(), getProducts()]);
  const reviews = summary ? pick(summary.reviews, new Set(products.map((p) => p.handle))) : [];
  if (!summary || !reviews.length) return null;

  return (
    <section
      aria-labelledby="reviews-title"
      className="relative mx-auto mt-[0.625rem] max-w-(--container) overflow-hidden bg-[#0d0d0d] px-(--gutter) py-12 text-white md:px-6 lg:px-10 lg:py-16"
    >
      {/* Concrete studio wall, like the Showroom. */}
      <div aria-hidden="true" className="absolute inset-0 opacity-70" style={textureStyle("concrete")} />
      <div aria-hidden="true" className="absolute inset-0 bg-[linear-gradient(180deg,rgba(0,0,0,0.6),rgba(0,0,0,0.2)_45%,rgba(0,0,0,0.75))]" />

      <div className="relative">
        <Reveal className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between" y={14}>
          <div>
            <Tape className="-rotate-[1.6deg]">
              <h2 id="reviews-title" className="font-display text-[clamp(1.875rem,6vw,3.25rem)] leading-none font-extrabold tracking-[-0.01em] uppercase">
                {copy.reviews.title}
              </h2>
            </Tape>
            <p className="mt-3 max-w-[38ch] text-[0.875rem] leading-relaxed text-white/70">{copy.reviews.lead}</p>
          </div>
          <RatingSummary average={summary.average} count={summary.count} className="self-start lg:self-auto" />
        </Reveal>

        <Carousel
          label={copy.reviews.listLabel}
          className="mt-8 lg:mt-10"
          gapClassName="gap-3 md:gap-4"
          gridClassName="md:grid md:grid-cols-2 lg:grid-cols-[1.3fr_1fr_1fr]"
        >
          {reviews.map((review, i) => (
            <Reveal
              as="li"
              key={review.id}
              delay={0.08 + i * 0.08}
              className={cn(
                "w-[82vw] max-w-[22rem] flex-none snap-start md:w-auto md:max-w-none",
                i === 0 && "md:col-span-2 lg:col-span-1 lg:row-span-2",
              )}
            >
              <ReviewCard review={review} tone="dark" showProduct featured={i === 0} />
            </Reveal>
          ))}
        </Carousel>
      </div>
    </section>
  );
}
