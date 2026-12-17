import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";

import { Reveal } from "@/components/motion/Reveal";
import { ProductCard } from "@/components/product/ProductCard";
import { ProductForm } from "@/components/product/ProductForm";
import { ProductHighlights, ProductInfo, ProductTagline } from "@/components/product/ProductInfo";
import { ProductMedia } from "@/components/product/ProductMedia";
import { SizeGuideTable } from "@/components/product/SizeGuide";
import { TrackProductView } from "@/components/product/TrackProductView";
import { VariantProvider } from "@/components/product/VariantContext";
import { ProductReviews } from "@/components/reviews/ProductReviews";
import { Stars } from "@/components/ui/Stars";
import { Carousel } from "@/components/ui/Carousel";
import { Container } from "@/components/ui/Container";
import { copy } from "@/config/copy";
import { modelSpecFor } from "@/config/models";
import { site } from "@/config/site";
import { getProduct, getProductReviews, getProducts, getRelatedProducts, getSizeGuide } from "@/lib/catalog";
import { pickerPhotos } from "@/lib/catalog/options";
import { formatRating } from "@/lib/catalog/reviews";
import { WRITE_REVIEW_ID } from "@/lib/reviews/submit";
import { isWomens } from "@/lib/catalog/order";
import { isSafeHandle } from "@/lib/format";
import { productJsonLd } from "@/lib/product-jsonld";
import { absoluteUrl } from "@/lib/seo";

export async function generateStaticParams() {
  const products = await getProducts();
  return products.map((p) => ({ handle: p.handle }));
}

export async function generateMetadata({ params }: PageProps<"/products/[handle]">): Promise<Metadata> {
  const { handle } = await params;
  if (!isSafeHandle(handle)) return {};
  const product = await getProduct(handle);
  if (!product) return {};

  return {
    title: product.title,
    description: product.description.slice(0, 160),
    alternates: { canonical: `/products/${product.handle}` },
    openGraph: {
      title: product.title,
      description: product.description.slice(0, 160),
      images: [{ url: product.featuredImage.url, alt: product.featuredImage.altText }],
    },
  };
}

/**
 * The page itself never reads `params`: the product is read inside <Suspense>. With Partial
 * Prefetching that lets Next.js serve an instant shell for any product, including ones added to the
 * store after the last deploy, and cache the finished page after the first visit.
 */
export default function ProductPage({ params }: PageProps<"/products/[handle]">) {
  return (
    <Suspense fallback={<ProductSkeleton />}>
      <ProductDetails params={params} />
    </Suspense>
  );
}

/**
 * The stars by the title, a link down to the reviews. With no reviews yet: empty stars and "Be the
 * first to review", which opens the review form.
 */
function RatingLine({ rating }: { rating: { value: number; count: number } | null }) {
  const className = "group mt-2.5 inline-flex min-h-6 items-center gap-2 font-nav text-[0.75rem] font-semibold tracking-[0.1em] text-black/60 uppercase";
  if (!rating) {
    return (
      <a href={`#${WRITE_REVIEW_ID}`} className={className}>
        <Stars value={0} decorative className="text-[0.9375rem]" trackClassName="text-black/15" />
        <span className="underline-offset-2 group-hover:text-black group-hover:underline">{copy.reviews.first}</span>
      </a>
    );
  }
  const { value, count } = rating;
  return (
    <a href="#reviews" className={className}>
      <span className="sr-only">{copy.reviews.jump(formatRating(value), count)}</span>
      <Stars value={value} decorative className="text-[0.9375rem]" trackClassName="text-black/15" />
      <span aria-hidden="true" className="text-black tabular-nums">
        {formatRating(value)}
      </span>
      <span aria-hidden="true" className="underline-offset-2 group-hover:underline">
        {copy.reviews.count(count)}
      </span>
    </a>
  );
}

function ProductSkeleton() {
  return (
    <div aria-hidden="true">
      <Container className="pt-5 pb-4 lg:pt-[2.125rem]">
        <div className="h-5 w-48 animate-pulse bg-white/10" />
      </Container>
      <section className="mx-auto max-w-(--container) bg-cream px-(--gutter) py-6 sm:px-6 lg:px-10 lg:py-10">
        <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-12">
          <div className="aspect-(--card-ratio) animate-pulse rounded-[0.375rem] bg-sand" />
          <div className="space-y-4">
            <div className="h-4 w-32 animate-pulse bg-sand" />
            <div className="h-14 w-4/5 animate-pulse bg-sand" />
            <div className="h-6 w-24 animate-pulse bg-sand" />
            <div className="h-12 w-full animate-pulse bg-sand" />
          </div>
        </div>
      </section>
    </div>
  );
}

async function ProductDetails({ params }: Pick<PageProps<"/products/[handle]">, "params">) {
  const { handle } = await params;
  if (!isSafeHandle(handle)) notFound();

  const product = await getProduct(handle);
  if (!product) notFound();

  const [related, sizeGuide, reviews] = await Promise.all([
    getRelatedProducts(product, 4),
    getSizeGuide(product),
    getProductReviews(product),
  ]);
  // The score by the title: the review field's own totals when it can be read, else Shopify's rating fields.
  const rating = reviews ? { value: reviews.average, count: reviews.count } : (product.rating ?? null);

  // The product for search engines and AI assistants (each size/colour with its price and stock),
  // and where it sits in the shop.
  const url = absoluteUrl(`/products/${product.handle}`);
  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      productJsonLd(product, url, site.shortName, reviews),
      {
        "@type": "BreadcrumbList",
        itemListElement: [
          { "@type": "ListItem", position: 1, name: copy.product.home, item: absoluteUrl("/") },
          { "@type": "ListItem", position: 2, name: copy.product.shopAll, item: absoluteUrl("/collections/all") },
          { "@type": "ListItem", position: 3, name: product.title, item: url },
        ],
      },
    ],
  };

  return (
    <>
      <script
        type="application/ld+json"
        // Escape "<" so product copy can never close the script tag.
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />

      <Container className="pt-5 pb-4 lg:pt-[2.125rem]">
        <nav aria-label={copy.a11y.breadcrumb} className="text-[0.75rem] text-white/55">
          <Link href="/" className="inline-block py-1 hover:text-gold">
            {copy.product.home}
          </Link>
          <span aria-hidden="true" className="mx-2">
            /
          </span>
          <Link href="/collections/all" className="inline-block py-1 hover:text-gold">
            {copy.product.shopAll}
          </Link>
          <span aria-hidden="true" className="mx-2">
            /
          </span>
          <span aria-current="page" className="text-white/85">
            {product.title}
          </span>
        </nav>
      </Container>

      <VariantProvider variants={product.variants}>
        <section className="mx-auto max-w-(--container) bg-cream px-(--gutter) py-6 text-black sm:px-6 lg:px-10 lg:py-10">
          {/*
            Phones: photos, buy box, information. Desktop: the information sits under the photos on
            the left and the buy box stays in view on the right (on screens tall enough), so an open
            block never leaves a blank column beside it.
          */}
          <div className="grid grid-cols-[minmax(0,1fr)] gap-8 lg:grid-cols-[minmax(0,1.15fr)_minmax(0,1fr)] lg:gap-x-12 lg:gap-y-8">
            <div className="min-w-0 lg:col-start-1 lg:row-start-1">
              <ProductMedia
                title={product.title}
                images={product.images.map((i) => ({ url: i.url, alt: i.altText }))}
                inPicker={[...pickerPhotos(product)]}
                model={modelSpecFor(product)}
              />
            </div>
            <TrackProductView handle={product.handle} />

            <div className="lg:col-start-2 lg:row-span-2 lg:row-start-1">
              <div className="lg:[@media(min-height:46rem)]:sticky lg:[@media(min-height:46rem)]:top-[calc(var(--header-h)+1.5rem)]">
                <p className="font-nav text-[0.75rem] font-semibold tracking-[0.12em] text-gold-soft uppercase">
                  {[product.collectionLabel ?? site.shortName, isWomens(product) ? copy.product.womens : null].filter(Boolean).join(" · ")}
                </p>
                <h1 className="mt-2 font-display text-[clamp(2.75rem,8vw,3.75rem)] leading-[0.95] font-extrabold tracking-[-0.01em] [word-spacing:0.05em] uppercase">
                  {product.title}
                </h1>
                <RatingLine rating={rating} />
                <ProductTagline product={product} />

                <div className="mt-5">
                  <ProductForm product={product} sizeGuide={sizeGuide && <SizeGuideTable guide={sizeGuide} title={product.title} />} />
                </div>

                <ProductHighlights product={product} />
              </div>
            </div>

            <div className="min-w-0 lg:col-start-1 lg:row-start-2">
              <ProductInfo product={product} />
            </div>
          </div>
        </section>
      </VariantProvider>

      <ProductReviews reviews={reviews} rating={rating} product={product} />

      {related.length > 0 && (
        <section
          aria-labelledby="related-title"
          className="mx-auto mt-[0.625rem] max-w-(--container) bg-cream px-(--gutter) py-8 pb-24 text-black sm:px-6 lg:px-10 lg:pb-8"
        >
          <h2
            id="related-title"
            className="font-display text-[1.8125rem] leading-none font-extrabold tracking-[-0.045em] [word-spacing:0.08em] uppercase"
          >
            {copy.product.related}
          </h2>
          <Carousel
            label={copy.product.related}
            className="mt-5"
            gridClassName="md:grid md:grid-cols-4 md:gap-x-3 md:gap-y-6"
          >
            {related.map((p, i) => (
              <Reveal as="li" key={p.id} delay={i * 0.06} className="w-[58vw] max-w-[16.25rem] flex-none snap-start md:w-auto md:max-w-none">
                <ProductCard product={p} size="lg" rail />
              </Reveal>
            ))}
          </Carousel>
        </section>
      )}
    </>
  );
}
