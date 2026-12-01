import type { Product } from "@/lib/catalog";
import type { Money } from "@/lib/catalog/types";
import { numericId } from "@/lib/catalog/variants";

const IN_STOCK = "https://schema.org/InStock";
const OUT_OF_STOCK = "https://schema.org/OutOfStock";
const NEW = "https://schema.org/NewCondition";

/** The schema.org property for each option name the store uses (others are left out). */
function propertyFor(optionName: string): string | null {
  const name = optionName.toLowerCase();
  if (name.includes("size")) return "size";
  if (name.includes("colo")) return "color";
  if (name.includes("gender")) return "suggestedGender";
  if (name.includes("material")) return "material";
  return null;
}

function offer(price: Money, available: boolean, url: string) {
  return { "@type": "Offer", url, price: Number(price.amount), priceCurrency: price.currencyCode, availability: available ? IN_STOCK : OUT_OF_STOCK, itemCondition: NEW };
}

/**
 * A product as Google and AI assistants read it. One variant: a Product with its Offer. Several
 * (sizes, colours): a ProductGroup with one Product + Offer per variant, each with its own price,
 * stock and link (?variant=), as Google asks for product variants.
 */
export function productJsonLd(product: Product, url: string, brand: string) {
  const common = {
    name: product.title,
    description: product.description,
    url,
    image: product.images.map((i) => i.url),
    brand: { "@type": "Brand", name: brand },
    category: product.productType || undefined,
  };

  if (product.variants.length <= 1) {
    const only = product.variants[0];
    return { "@type": "Product", "@id": `${url}#product`, ...common, offers: offer(only?.price ?? product.price, only?.availableForSale ?? product.availableForSale, url) };
  }

  const varies = product.options.filter((o) => o.values.length > 1).map((o) => propertyFor(o.name)).filter((p): p is string => Boolean(p));
  return {
    "@type": "ProductGroup",
    "@id": `${url}#product`,
    ...common,
    productGroupID: numericId(product.id),
    variesBy: [...new Set(varies)].map((p) => `https://schema.org/${p}`),
    hasVariant: product.variants.map((v) => {
      const link = `${url}?variant=${numericId(v.id)}`;
      const properties: Record<string, unknown> = {};
      for (const o of v.selectedOptions) {
        const property = propertyFor(o.name);
        // Gender lives in the audience (schema.org has no suggestedGender on Product itself).
        if (property === "suggestedGender") properties.audience = { "@type": "PeopleAudience", suggestedGender: o.value.toLowerCase() };
        else if (property) properties[property] = o.value;
      }
      return {
        "@type": "Product",
        "@id": `${link}#variant`,
        // Shopify's variant id: unique and stable, so each variant is its own item.
        sku: numericId(v.id),
        name: `${product.title} - ${v.title}`,
        url: link,
        image: v.image?.url ?? product.featuredImage.url,
        ...properties,
        offers: offer(v.price, v.availableForSale, link),
      };
    }),
  };
}
