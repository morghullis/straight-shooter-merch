"use client";

import { useActionState, useEffect, useId, useRef, useState, useTransition } from "react";

import { sendReview, type ReviewState } from "@/app/review-actions";
import { Button } from "@/components/ui/Button";
import { STAR_PATH } from "@/components/ui/Stars";
import { copy } from "@/config/copy";
import { cn } from "@/lib/cn";
import { BODY_MAX, TITLE_MAX, WRITE_REVIEW_ID } from "@/lib/reviews/submit";

const t = copy.reviews.form;
const initial: ReviewState = { status: "idle" };

const label = "font-nav text-[0.6875rem] font-semibold tracking-[0.14em] text-black/70 uppercase";
const note = "mt-1.5 text-[0.75rem] text-black/50";
const line =
  "mt-1 w-full rounded-none border-0 border-b-[0.1875rem] border-[#14110a] bg-transparent px-0 text-[1.0625rem] font-medium placeholder:text-[#14110a]/35 focus:border-b-[0.3125rem] focus:outline-none aria-[invalid=true]:border-[#8f1010]";

/**
 * Five big stars to pick a rating: a radio group (arrow keys move between them), gold up to the
 * star under the pointer or the one chosen, with what that number of stars means beside them.
 */
function StarPicker({ value, onChange, invalid, describedBy }: { value: number; onChange: (n: number) => void; invalid: boolean; describedBy: string }) {
  const [hover, setHover] = useState(0);
  const shown = hover || value;
  const id = useId();

  return (
    <fieldset role="radiogroup" aria-labelledby={`${id}-legend`} aria-describedby={describedBy} aria-invalid={invalid || undefined}>
      <legend id={`${id}-legend`} className={label}>
        {t.rating}
      </legend>
      <div className="mt-2 flex flex-wrap items-center gap-x-4 gap-y-1">
        <div className="-ml-1 flex" onMouseLeave={() => setHover(0)}>
          {[1, 2, 3, 4, 5].map((n) => (
            <label key={n} htmlFor={`${id}-${n}`} onMouseEnter={() => setHover(n)} className="group relative cursor-pointer p-1">
              <input
                id={`${id}-${n}`}
                type="radio"
                name="rating"
                value={n}
                checked={value === n}
                onChange={() => onChange(n)}
                className="peer sr-only"
              />
              <span className="sr-only">
                {t.star(n)}, {t.ratingWords[n - 1]}
              </span>
              <svg
                viewBox="0 0 24 24"
                aria-hidden="true"
                className={cn(
                  "block size-9 rounded-[0.25rem] fill-current transition-[color,scale] duration-150 peer-focus-visible:outline-2 peer-focus-visible:outline-offset-1 peer-focus-visible:outline-black motion-safe:group-hover:scale-110 motion-safe:group-active:scale-90 sm:size-10",
                  shown >= n ? "text-gold" : invalid ? "text-[#8f1010]/20" : "text-black/[0.12]",
                  value === n && "motion-safe:animate-[star-pop_0.3s_ease-out]",
                )}
              >
                <path d={STAR_PATH} />
              </svg>
            </label>
          ))}
        </div>
        <span aria-hidden="true" className={cn("font-display text-[1.25rem] leading-none font-extrabold tracking-[-0.01em] uppercase", shown ? "text-black" : "text-black/35")}>
          {shown ? t.ratingWords[shown - 1] : t.ratingHint}
        </span>
      </div>
    </fieldset>
  );
}

/**
 * "Write a review" under a product's reviews: a button that opens the form (links to
 * `#write-review` open it too). The review goes to Judge.me through `sendReview`; what the customer
 * typed stays in the form when something is wrong, so nothing has to be written twice.
 */
export function ReviewForm({ handle, title }: { handle: string; title: string }) {
  const [state, action, pending] = useActionState(sendReview, initial);
  const [, startTransition] = useTransition();
  const [open, setOpen] = useState(false);
  const [rating, setRating] = useState(0);
  const [count, setCount] = useState(0);
  const form = useRef<HTMLFormElement>(null);
  const opener = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLDivElement>(null);
  const thanks = useRef<HTMLDivElement>(null);
  /** Where the keyboard goes once the form has opened or closed. */
  const focusNext = useRef<"form" | "opener" | null>(null);
  const wrong = state.status === "error" ? state.field : undefined;
  const msgId = useId();

  function toggle(next: boolean) {
    focusNext.current = next ? "form" : "opener";
    setOpen(next);
  }

  // Opened: bring the form into view and put the keyboard on the first star. Closed: back on the button.
  useEffect(() => {
    const target = focusNext.current;
    focusNext.current = null;
    if (target === "form" && box.current) {
      box.current.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
      box.current.querySelector<HTMLInputElement>('input[name="rating"]')?.focus({ preventScroll: true });
    } else if (target === "opener") {
      opener.current?.querySelector("button")?.focus();
    }
  }, [open]);

  // "Be the first to review" by the name links to #write-review: it opens the form.
  useEffect(() => {
    function fromHash() {
      if (location.hash !== `#${WRITE_REVIEW_ID}`) return;
      history.replaceState(null, "", location.pathname + location.search);
      focusNext.current = "form";
      setOpen(true);
    }
    const first = setTimeout(fromHash);
    window.addEventListener("hashchange", fromHash);
    return () => {
      clearTimeout(first);
      window.removeEventListener("hashchange", fromHash);
    };
  }, []);

  // A wrong field gets the keyboard, so the message is read out and it can be fixed. Sent: the thanks.
  useEffect(() => {
    if (state.status === "sent") thanks.current?.focus();
    if (!wrong) return;
    const field = wrong === "rating" ? 'input[name="rating"]' : `[name="${wrong}"]`;
    form.current?.querySelector<HTMLElement>(field)?.focus();
  }, [state, wrong]);

  if (state.status === "sent") {
    return (
      <div ref={thanks} tabIndex={-1} id={WRITE_REVIEW_ID} role="status" className="scroll-mt-[calc(var(--header-h)+1rem)] rounded-[0.375rem] outline-none lg:col-span-full border border-black/[0.07] bg-white px-5 py-6 sm:px-8">
        <p className="font-display text-[clamp(2rem,6vw,2.75rem)] leading-[0.9] font-extrabold tracking-[-0.01em] uppercase">{t.sentTitle}</p>
        <p className="mt-2 max-w-[48ch] text-[0.9375rem] leading-relaxed text-black/70">{t.sentText}</p>
      </div>
    );
  }

  if (!open) {
    return (
      <div ref={opener} id={WRITE_REVIEW_ID} className="-mt-2 scroll-mt-[calc(var(--header-h)+1rem)] self-start lg:col-start-1">
        <Button variant="ink" size="md" onClick={() => toggle(true)}>
          {t.write}
        </Button>
      </div>
    );
  }

  return (
    <div ref={box} id={WRITE_REVIEW_ID} className="scroll-mt-[calc(var(--header-h)+1rem)] rounded-[0.375rem] lg:col-span-full border border-black/[0.07] bg-white px-5 py-6 sm:px-8 sm:py-8">
      <div className="flex flex-wrap items-baseline justify-between gap-x-6 gap-y-1">
        <h3 className="font-display text-[1.75rem] leading-none font-extrabold tracking-[-0.03em] uppercase">{t.heading}</h3>
        <p className="font-nav text-[0.6875rem] tracking-[0.12em] text-black/45 uppercase">{t.about(title)}</p>
      </div>

      <form
        ref={form}
        noValidate
        onSubmit={(e) => {
          e.preventDefault();
          if (pending) return;
          const data = new FormData(e.currentTarget);
          startTransition(() => action(data));
        }}
        className="mt-6 grid gap-6 sm:grid-cols-2"
      >
        <input type="hidden" name="handle" value={handle} />

        <div className="sm:col-span-2">
          <StarPicker value={rating} onChange={setRating} invalid={wrong === "rating" && !rating} describedBy={msgId} />
        </div>

        <div className="sm:col-span-2">
          <label htmlFor="review-title" className={label}>
            {t.title}
          </label>
          <input
            id="review-title"
            name="title"
            autoComplete="off"
            maxLength={TITLE_MAX}
            placeholder={t.titlePlaceholder}
            aria-invalid={wrong === "title"}
            aria-describedby={msgId}
            className={cn(line, "h-12")}
          />
        </div>

        <div className="sm:col-span-2">
          <div className="flex items-baseline justify-between">
            <label htmlFor="review-body" className={label}>
              {t.body}
            </label>
            <span aria-hidden="true" className="font-nav text-[0.6875rem] text-black/45 tabular-nums">
              {count}/{BODY_MAX}
            </span>
          </div>
          <textarea
            id="review-body"
            name="body"
            required
            rows={5}
            maxLength={BODY_MAX}
            placeholder={t.bodyPlaceholder}
            onChange={(e) => setCount(e.target.value.length)}
            aria-invalid={wrong === "body"}
            aria-describedby={msgId}
            className={cn(line, "min-h-[8rem] resize-y py-2 leading-relaxed")}
          />
        </div>

        <div>
          <label htmlFor="review-name" className={label}>
            {t.name}
          </label>
          <input
            id="review-name"
            name="name"
            autoComplete="name"
            required
            maxLength={50}
            placeholder={t.namePlaceholder}
            aria-invalid={wrong === "name"}
            aria-describedby={`review-name-note ${msgId}`}
            className={cn(line, "h-12")}
          />
          <p id="review-name-note" className={note}>
            {t.nameNote}
          </p>
        </div>

        <div>
          <label htmlFor="review-email" className={label}>
            {t.email}
          </label>
          <input
            id="review-email"
            name="email"
            type="email"
            inputMode="email"
            autoComplete="email"
            required
            maxLength={254}
            placeholder={t.emailPlaceholder}
            aria-invalid={wrong === "email"}
            aria-describedby={`review-email-note ${msgId}`}
            className={cn(line, "h-12")}
          />
          <p id="review-email-note" className={note}>
            {t.emailNote}
          </p>
        </div>

        {/* Honeypot, a box nobody sees (browsers fill text fields in by themselves). */}
        <div aria-hidden="true" className="absolute -left-[625rem] size-0 overflow-hidden">
          <label>
            {t.trap}
            <input type="checkbox" name="extra" tabIndex={-1} autoComplete="off" />
          </label>
        </div>

        <div className="sm:col-span-2">
          <p id={msgId} role={state.status === "error" ? "alert" : undefined} className={cn("text-[0.8125rem] font-semibold text-[#8f1010]", state.status === "error" && "mb-4")}>
            {state.status === "error" ? state.message : null}
          </p>
          <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
            <Button type="submit" variant="gold" size="lg" aria-disabled={pending} className={cn("w-full sm:w-auto", pending && "opacity-60")}>
              {pending ? t.sending : t.send}
            </Button>
            <button
              type="button"
              onClick={() => toggle(false)}
              className="font-nav text-[0.75rem] font-semibold tracking-[0.12em] text-black/55 uppercase underline-offset-4 hover:text-black hover:underline"
            >
              {t.cancel}
            </button>
          </div>
          <p className="mt-4 text-[0.75rem] text-black/45">{t.fine}</p>
        </div>
      </form>
    </div>
  );
}
