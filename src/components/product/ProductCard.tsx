import Link from "next/link";

import { copy } from "@/config/copy";
import type { Product } from "@/lib/catalog";
import { saleOf } from "@/lib/catalog/discounts";
import { formatRating } from "@/lib/catalog/reviews";
import { galleryPhotos, pickerPhotos } from "@/lib/catalog/options";
import { isWomens } from "@/lib/catalog/order";
import { Price } from "@/components/ui/Price";
import { Stars } from "@/components/ui/Stars";
import { listPrice, numericId } from "@/lib/catalog/variants";
import { cn } from "@/lib/cn";
import { formatMoney } from "@/lib/format";

import { CardGallery } from "./CardGallery";
import { productColors, Swatches } from "./Swatches";

/** Angles shown in a card carousel, so a store with many product photos stays light. */
const MAX_ANGLES = 6;

interface ProductCardProps {
  product: Product;
  priority?: boolean;
  /** "sm" is the 6-up home grid at design scale; "lg" is the roomier collection grid. */
  size?: "sm" | "lg";
  /** True when the card is in a phone rail (horizontal scroller): no inner swipe there. */
  rail?: boolean;
  /** Open the product on this variant (e.g. the colour a list is filtered by). */
  variantId?: string | null;
  className?: string;
}

/** Sizes offered by the product, in the order the merchant listed them. */
function sizeList(product: Product): string[] {
  return product.options.find((o) => o.name.toLowerCase() === "size")?.values ?? [];
}

/**
 * Sand tile with the name and price underneath. The picture is a carousel of the product's
 * angles (see CardGallery); on a hover-capable device the first slide cross-fades to the
 * on-model shot. Touch devices keep the garment and swipe through the angles.
 */
export function ProductCard({ product, priority = false, size = "sm", rail = false, variantId, className }: ProductCardProps) {
  const lg = size === "lg";
  const href = `/products/${product.handle}${variantId ? `?variant=${numericId(variantId)}` : ""}`;
  const hover = product.hoverImage;
  // The product's show, and "Women's" for pieces cut for women: Shopify's collection and category fields.
  const label = [product.collectionLabel, isWomens(product) ? copy.product.womens : null].filter(Boolean).join(" · ");
  const sizes = lg ? sizeList(product) : [];
  const { price, from, compareAt } = listPrice(product);
  const sale = saleOf(product);
  const rating = product.rating;
  const imageSizes = lg
    ? "(min-width: 1326px) 20.4vw, (min-width: 1024px) 270px, (min-width: 640px) 33vw, 50vw"
    : "(min-width: 1326px) 13vw, (min-width: 1024px) 173px, (min-width: 640px) 33vw, 50vw";

  // The carousel is the product's own angles; the on-model shot lives on hover, so it is left out here.
  // A product with one photo per value of an option (seven quotes) shows one of them, not all.
  const angles = galleryPhotos(product.images, pickerPhotos(product), product.variants[0]?.image?.url ?? null)
    .filter((image) => image.url !== hover?.url)
    .slice(0, MAX_ANGLES)
    .map((image) => ({ url: image.url, alt: image.altText || product.title }));

  return (
    <article className={cn("group/card", className)}>
      <CardGallery
        title={product.title}
        href={href}
        images={angles.length ? angles : [{ url: product.featuredImage.url, alt: product.featuredImage.altText || product.title }]}
        hover={hover ? { url: hover.url, alt: hover.altText || copy.product.onModel } : null}
        priority={priority}
        sizes={imageSizes}
        lg={lg}
        soldOut={!product.availableForSale}
        sale={sale ?? undefined}
        rail={rail}
      />

      <Link href={href} className="block focus-visible:outline-offset-4">
        {/*
          Every card has the same rows above the price (one for the show, two for the name, kept
          even when empty or short), so the prices of a row line up at the same height.
        */}
        {/* The show on the left; the stars on the right of the same row, so cards with and without reviews stay even. */}
        <div
          className={cn(
            "flex items-center justify-between gap-2 px-[0.1875rem] font-nav font-semibold tracking-[0.1em] uppercase",
            lg ? "mt-2.5 text-[0.625rem] leading-[0.875rem]" : "mt-[0.375rem] text-[0.5rem] leading-[0.6875rem]",
          )}
        >
          <p aria-hidden={label ? undefined : true} className="min-w-0 truncate text-gold-soft">
            {label || " "}
          </p>
          {rating && (
            <p className="flex flex-none items-center gap-[0.35em] tracking-normal text-black/50">
              <Stars value={rating.value} className={lg ? "text-[0.6875rem]" : "text-[0.5625rem]"} trackClassName="text-black/15" />
              <span aria-hidden="true" className="text-black/75 tabular-nums">
                {formatRating(rating.value)}
              </span>
              <span aria-hidden="true">({rating.count})</span>
              <span className="sr-only">{copy.reviews.count(rating.count)}</span>
            </p>
          )}
        </div>
        {/* The name leads: the site's display type (like the tiles and the product page title). */}
        <h3
          className={cn(
            "line-clamp-2 min-h-[2lh] px-[0.1875rem] font-display leading-[1.05] font-extrabold tracking-[-0.01em] text-black uppercase [word-spacing:0.05em] group-hover/card:underline group-hover/card:underline-offset-2",
            lg ? "mt-1 text-[1.25rem] sm:text-[1.5rem]" : "mt-0.5 text-[1.125rem]",
          )}
        >
          {product.title}
        </h3>
        {/* The price under it, in the same type, smaller (sign and cents raised, like the Showroom's tape). */}
        <div className={cn("flex items-baseline justify-between gap-2 px-[0.1875rem]", lg ? "mt-1.5" : "mt-1")}>
          <p className="flex min-w-0 flex-wrap items-baseline gap-x-1.5 text-black">
            {from && (
              <span className={cn("font-nav leading-none font-semibold tracking-[0.12em] text-black/55 uppercase", lg ? "text-[0.625rem]" : "text-[0.5625rem]")}>
                {copy.product.from}
              </span>
            )}
            <Price amount={price.amount} currency={price.currencyCode} className={lg ? "text-[1.25rem] sm:text-[1.375rem] [--price-minor:0.55em]" : "text-[0.875rem] [--price-minor:0.6em]"} />
            {compareAt && (
              <s className={cn("leading-none text-black/45", lg ? "text-[0.75rem] sm:text-[0.8125rem]" : "text-[0.625rem]")}>
                <span className="sr-only">{copy.product.regularPrice} </span>
                {formatMoney(compareAt.amount, compareAt.currencyCode)}
              </s>
            )}
          </p>
          <Swatches colors={productColors(product)} size={size} />
        </div>

        {sizes.length > 1 && (
          <p
            className="px-[0.1875rem] pt-0.5 font-nav text-[0.6875rem] tracking-[0.12em] text-black/45 uppercase opacity-0 transition-opacity duration-300 group-hover/card:opacity-100 pointer-coarse:opacity-100"
            aria-label={`${copy.product.sizes}: ${sizes.join(", ")}`}
          >
            {sizes.join(" · ")}
          </p>
        )}
      </Link>
    </article>
  );
}
