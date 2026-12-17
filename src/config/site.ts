/**
 * Single place for the brand copy and the fixed links. The catalog itself (products,
 * collections, their art and order) comes from Shopify. Re-skinning the storefront for
 * another brand means editing this file.
 */

export const site = {
  name: "The Stephen A. Smith Shop",
  shortName: "Stephen A. Smith Shop",
  description:
    "Straight talk. Real fans. Official merch. Hoodies, hats, tees and more from The Stephen A. Smith Show, POTUS and The Culture Table.",
  url: process.env.NEXT_PUBLIC_SITE_URL ?? "http://localhost:3000",
  currency: "USD",
} as const;

/**
 * Which Shopify collections drive the site's order. The merchant sorts them by hand in the admin
 * (Products > Collections > sort: Manually); the site follows.
 */
export const catalogOrder = {
  /** Its order is the order of every product list on the site (new products not in it come after). */
  collection: "shop-all",
} as const;

/** Home page content that is not part of the hero or the tiles. */
export const home = {
  featured: { title: "Featured Products", count: 6, cta: { label: "View all", href: "/collections/all" } },
  tilesLabel: "Collections and products",
  tileCta: "Shop the collection",
  tileProductCta: "Shop it",
  /**
   * The strip's first `slots` tiles only turn between this collection's products (in its Shopify
   * order); the last tile turns between the collections and every other product.
   */
  stripLead: { collection: "the-stephen-a-smith-show", slots: 3 },
  /** The showroom's pieces: one product per Shopify product type, in this order. */
  showroomTypes: ["Hoodie", "Hat", "Tee"],
  /** "The Fans Have Spoken": how many reviews it shows, and the fewest stars a review needs to be one of them. */
  reviews: { count: 5, minStars: 4 },
} as const;

/**
 * The navigation starts with these; every collection published on the storefront follows, by its
 * `position` in Shopify (see `getNavLinks`). "Shop All" is a collection in Shopify (position 0).
 */
export const navStart = [{ label: "Home", href: "/" }] as const;

export const hero = {
  lines: [
    { text: "Straight Talk.", tone: "light", tracking: "-0.022em" },
    { text: "Real Fans.", tone: "light", tracking: "-0.028em" },
    { text: "Official Merch.", tone: "gold", tracking: "0em" },
  ],
  cta: { label: "Shop All Merch", href: "/collections/all" },
  ghostWords: [
    "Sports",
    "Politics",
    "Culture",
    "Real Talk",
    "No Filter",
    "Stephen A.",
    "Smith",
  ],
} as const;

/** The footer's "Shop" column lists the navigation (without Home); then this one, with the store's policies from Shopify after these links. */
export const footerShopTitle = "Shop";
export const footerHelp = {
  title: "Help",
  links: [
    { label: "Search", href: "/search" },
    { label: "My Account", href: "/account" },
    { label: "Contact", href: "/contact" },
  ],
} as const;

/** DOM id of the footer's last row (copyright + animation switch). The sticky buy bar tucks away when it appears so it never covers it. */
export const FOOTER_END_ID = "footer-end";
