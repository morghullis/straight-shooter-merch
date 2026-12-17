import Image from "next/image";
import Link from "next/link";

import { Stars } from "@/components/ui/Stars";
import { copy } from "@/config/copy";
import type { Review } from "@/lib/catalog";
import { cn } from "@/lib/cn";

const dateFormat = new Intl.DateTimeFormat("en-US", { month: "short", day: "numeric", year: "numeric", timeZone: "UTC" });

function reviewDate(iso: string): string | null {
  const time = Date.parse(iso);
  return Number.isFinite(time) ? dateFormat.format(time) : null;
}

/** A small rubber stamp: "Verified buyer", "Store review". */
function Stamp({ children, dark }: { children: React.ReactNode; dark: boolean }) {
  return (
    <span
      className={cn(
        "inline-flex -rotate-2 items-center gap-1 rounded-[0.125rem] border px-1.5 py-[0.1875rem] font-nav text-[0.5625rem] leading-none font-semibold tracking-[0.16em] uppercase",
        dark ? "border-gold/70 text-gold" : "border-gold-soft text-[#9a6c12]",
      )}
    >
      {children}
    </span>
  );
}

function Check() {
  return (
    <svg viewBox="0 0 12 12" aria-hidden="true" className="size-[0.75em] fill-none stroke-current stroke-[1.8]">
      <path d="M2.2 6.4l2.4 2.3 5.2-5.4" strokeLinecap="round" strokeLinejoin="round" />
    </svg>
  );
}

/**
 * One customer review: stars and date, the words, the reviewer (initial, first name and last
 * initial, a "Verified buyer" stamp when Judge.me matched an order) and, on the home page, the
 * product it is about with a link to it. `featured` sets the words big, for the lead card.
 */
export function ReviewCard({
  review,
  tone = "dark",
  showProduct = false,
  featured = false,
  className,
}: {
  review: Review;
  tone?: "dark" | "light";
  showProduct?: boolean;
  featured?: boolean;
  className?: string;
}) {
  const dark = tone === "dark";
  const date = reviewDate(review.date);
  const { product } = review;

  return (
    <article
      aria-label={product ? copy.reviews.reviewOf(product.title) : copy.reviews.storeReview}
      className={cn(
        "relative flex h-full flex-col overflow-hidden rounded-[0.375rem] border p-5 sm:p-6",
        dark ? "border-white/10 bg-[#141416]/90 text-white backdrop-blur-[2px]" : "border-black/[0.07] bg-white text-black",
        className,
      )}
    >
      {/* A big quote mark behind the words. */}
      <span
        aria-hidden="true"
        className={cn(
          // Under the date row, so it never sits on the date.
          "pointer-events-none absolute right-4 font-serif leading-none select-none",
          featured ? "top-9 text-[5rem] md:text-[8rem]" : "top-9 text-[5rem]",
          dark ? "text-gold/20" : "text-gold-soft/25",
        )}
      >
        &ldquo;
      </span>

      <div className="relative flex items-center justify-between gap-3">
        <Stars value={review.rating} className={featured ? "text-[0.9375rem] md:text-[1.125rem]" : "text-[0.9375rem]"} trackClassName={dark ? "text-white/15" : "text-black/12"} />
        {date && (
          <time dateTime={review.date} className={cn("font-nav text-[0.6875rem] tracking-[0.12em] uppercase", dark ? "text-white/45" : "text-black/45")}>
            {date}
          </time>
        )}
      </div>

      <blockquote
        className={cn(
          "relative mt-4 flex-1 break-words",
          // The lead card sets the words big where it has room (on phones every card is the same size, in a row).
          featured ? "text-[0.9375rem] leading-relaxed md:font-serif md:text-[1.375rem] md:leading-[1.4] lg:text-[1.5rem]" : "text-[0.9375rem] leading-relaxed",
          dark ? (featured ? "text-white/85 md:text-white" : "text-white/85") : "text-black/80",
        )}
      >
        <p>{review.body}</p>
      </blockquote>

      <footer className="relative mt-5 flex items-center gap-3">
        <span
          aria-hidden="true"
          className={cn("grid size-9 flex-none place-items-center rounded-full font-display text-[1.125rem] font-extrabold", dark ? "bg-gold text-black" : "bg-black text-gold")}
        >
          {review.initial}
        </span>
        <div className="min-w-0">
          <p className="truncate font-nav text-[0.8125rem] font-semibold tracking-[0.08em] uppercase">{review.author}</p>
          {review.verified && (
            <p className="mt-1">
              <Stamp dark={dark}>
                <Check />
                {copy.reviews.verified}
              </Stamp>
            </p>
          )}
        </div>
      </footer>

      {showProduct &&
        (product ? (
          <Link
            href={`/products/${product.handle}`}
            className={cn("group relative mt-5 flex items-center gap-3 border-t pt-4", dark ? "border-white/10" : "border-black/10")}
          >
            {product.image && (
              <span className="relative block size-11 flex-none overflow-hidden rounded-[0.25rem] bg-sand">
                <Image src={product.image} alt="" fill sizes="44px" className="object-contain" />
              </span>
            )}
            <span className="min-w-0">
              <span className={cn("block truncate font-display text-[0.9375rem] leading-tight font-extrabold uppercase transition-colors", dark ? "group-hover:text-gold" : "group-hover:text-gold-soft")}>
                {product.title}
              </span>
              <span className={cn("mt-0.5 block font-nav text-[0.625rem] font-semibold tracking-[0.14em] uppercase", dark ? "text-gold" : "text-[#9a6c12]")}>
                {copy.showroom.shop} <span aria-hidden="true">→</span>
              </span>
            </span>
          </Link>
        ) : (
          <p className={cn("relative mt-5 border-t pt-4", dark ? "border-white/10" : "border-black/10")}>
            <Stamp dark={dark}>{copy.reviews.storeReview}</Stamp>
          </p>
        ))}
    </article>
  );
}
