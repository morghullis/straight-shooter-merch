import type { Metadata } from "next";

import { CollectionStrip } from "@/components/home/CollectionStrip";
import { FeaturedProducts } from "@/components/home/FeaturedProducts";
import { HeroSection } from "@/components/home/HeroSection";
import { Marquee } from "@/components/home/Marquee";
import { Showroom } from "@/components/home/Showroom";
import { Testimonials } from "@/components/home/Testimonials";
import { site } from "@/config/site";
import { absoluteUrl } from "@/lib/seo";

export const metadata: Metadata = {
  alternates: { canonical: "/" },
};

/** Who the shop is, for search engines and AI assistants: the store, its logo, its search. */
const storeJsonLd = {
  "@context": "https://schema.org",
  "@graph": [
    {
      "@type": "OnlineStore",
      "@id": absoluteUrl("/#store"),
      name: site.name,
      alternateName: site.shortName,
      url: absoluteUrl("/"),
      description: site.description,
      logo: absoluteUrl("/images/brand/logo-stephen-a.webp"),
      currenciesAccepted: site.currency,
      contactPoint: { "@type": "ContactPoint", contactType: "customer service", url: absoluteUrl("/contact") },
    },
    {
      "@type": "WebSite",
      "@id": absoluteUrl("/#website"),
      url: absoluteUrl("/"),
      name: site.shortName,
      publisher: { "@id": absoluteUrl("/#store") },
      potentialAction: {
        "@type": "SearchAction",
        target: { "@type": "EntryPoint", urlTemplate: `${absoluteUrl("/search")}?q={search_term_string}` },
        "query-input": "required name=search_term_string",
      },
    },
  ],
};

export default function HomePage() {
  return (
    <>
      <script type="application/ld+json" dangerouslySetInnerHTML={{ __html: JSON.stringify(storeJsonLd).replace(/</g, "\\u003c") }} />
      {/* The reference design: header (layout) + these three blocks. */}
      <HeroSection />
      <CollectionStrip />
      <FeaturedProducts />

      {/* Below the fold: the 3D showroom, what buyers say, and the catchphrases. */}
      <Showroom />
      <Testimonials />
      <Marquee />
    </>
  );
}
