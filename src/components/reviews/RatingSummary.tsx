import { Stars } from "@/components/ui/Stars";
import { copy } from "@/config/copy";
import { formatRating } from "@/lib/catalog/reviews";
import { cn } from "@/lib/cn";

/**
 * The overall score, like a broadcast scoreboard: the average big in gold, the stars and how many
 * reviews it comes from, and where the reviews are collected.
 */
export function RatingSummary({
  average,
  count,
  tone = "dark",
  className,
}: {
  average: number;
  count: number;
  tone?: "dark" | "light";
  className?: string;
}) {
  const dark = tone === "dark";
  const value = formatRating(average);

  return (
    <div
      className={cn(
        "inline-flex items-center gap-4 rounded-[0.375rem] border px-5 py-4",
        dark ? "border-white/12 bg-black/60 text-white backdrop-blur-sm" : "border-black/[0.07] bg-white text-black",
        className,
      )}
    >
      <p className="font-display text-[3.25rem] leading-[0.85] font-extrabold tracking-[-0.02em] tabular-nums">
        <span className="sr-only">{copy.reviews.rated(value)}. </span>
        <span aria-hidden="true" className={dark ? "text-gold" : "text-black"}>
          {value}
        </span>
      </p>
      <div>
        <Stars value={average} decorative className="text-[1.125rem]" trackClassName={dark ? "text-white/15" : "text-black/12"} />
        <p className={cn("mt-1.5 font-nav text-[0.75rem] font-semibold tracking-[0.12em] uppercase", dark ? "text-white/80" : "text-black/70")}>
          {copy.reviews.count(count)}
        </p>
        <p className={cn("mt-0.5 font-nav text-[0.625rem] tracking-[0.12em] uppercase", dark ? "text-white/40" : "text-black/40")}>{copy.reviews.source}</p>
      </div>
    </div>
  );
}
