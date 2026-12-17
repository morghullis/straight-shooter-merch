import { copy } from "@/config/copy";
import { formatRating } from "@/lib/catalog/reviews";
import { cn } from "@/lib/cn";

export const STAR_PATH = "M12 2.6l2.9 5.9 6.5.95-4.7 4.6 1.1 6.45L12 17.45 6.2 20.5l1.1-6.45-4.7-4.6 6.5-.95z";

/**
 * Five stars filled to the rating (halves and parts too: each star fills by its own share), gold on
 * a faint track. Read out as "Rated 4.5 out of 5" unless `decorative` (when a label next to it says so).
 */
export function Stars({
  value,
  className,
  trackClassName = "text-current/20",
  decorative = false,
}: {
  value: number;
  /** Size (the stars are 1em) and colour (`text-…`) of the filled stars. */
  className?: string;
  trackClassName?: string;
  decorative?: boolean;
}) {
  return (
    <span
      role={decorative ? undefined : "img"}
      aria-label={decorative ? undefined : copy.reviews.rated(formatRating(value))}
      aria-hidden={decorative || undefined}
      className={cn("inline-flex shrink-0 items-center gap-[0.12em] text-gold leading-none", className)}
    >
      {[0, 1, 2, 3, 4].map((i) => {
        const fill = Math.min(1, Math.max(0, value - i));
        return (
          <span key={i} className="relative block size-[1em]">
            <svg viewBox="0 0 24 24" aria-hidden="true" className={cn("absolute inset-0 size-full fill-current", trackClassName)}>
              <path d={STAR_PATH} />
            </svg>
            {fill > 0 && (
              <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${fill * 100}%` }}>
                <svg viewBox="0 0 24 24" aria-hidden="true" className="block size-[1em] fill-current">
                  <path d={STAR_PATH} />
                </svg>
              </span>
            )}
          </span>
        );
      })}
    </span>
  );
}
