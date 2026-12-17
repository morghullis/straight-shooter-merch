import type { Rating } from "./reviews";

export interface Money {
  amount: string;
  currencyCode: string;
}

export interface CatalogImage {
  url: string;
  altText: string;
  width: number;
  height: number;
}

export interface SelectedOption {
  name: string;
  value: string;
}

export interface ProductVariant {
  id: string;
  title: string;
  availableForSale: boolean;
  price: Money;
  /** The "was" price: Shopify's compare-at price, or the usual price when a discount is in `price`. A sale when it is higher than `price`. */
  compareAtPrice?: Money | null;
  /** The automatic discount already taken off `price`: its name in Shopify ("HBCU 10"), the price without it and its sticker. */
  discount?: { title: string; regular: Money; sticker?: string | null } | null;
  /** The variant's own picture in Shopify (e.g. the white tee for "White"). */
  image?: CatalogImage | null;
  selectedOptions: SelectedOption[];
}

export interface ProductOption {
  id: string;
  name: string;
  values: string[];
}

/** A product's 3D model (Shopify custom fields `model_3d`, `model_3d_hd`, `model_3d_view`). The showroom shows the same one. */
export interface Model3D {
  /** Light GLB: phones, the showroom and the 3D viewer. */
  src: string;
  /** Detailed GLB for the product page on a big screen with a mouse. */
  hd?: string | null;
  /** Size of the model's longest side, in scene units. */
  fit?: number;
  /** Resting turn in degrees (0 = the front faces the camera). */
  yaw?: number;
}

/** A colour the product comes in (Shopify's category field "Color"), with its swatch when Shopify has one. */
export interface ProductColor {
  label: string;
  /** CSS colour, e.g. "#000000"; null when Shopify has none for it. */
  hex: string | null;
}

/**
 * The product page's extra fields (custom fields in Shopify, pinned on every product). Each one is
 * optional: the page shows a block only when its field is filled in.
 */
/** A size table from Shopify (Content > Metaobjects > Size guide), for the product types it lists. */
export interface SizeGuide {
  /** Lower-cased product types that use it. */
  productTypes: string[];
  /** e.g. "Inches". */
  unit: string | null;
  /** Column names, then one row per size. */
  columns: string[];
  rows: string[][];
  note: string | null;
  chart: CatalogImage | null;
}

export interface ProductDetails {
  /** Short line under the product name (custom field `tagline`). */
  tagline: string | null;
  /** Key points, one per entry (`highlights`). */
  highlights: string[];
  /** e.g. "100% ring-spun cotton" (`material`). */
  material: string | null;
  /** e.g. "Unisex, true to size" (`fit`). */
  fit: string | null;
  /** Care instructions, one per line (`care`). */
  care: string[];
  /** This product's own size guide, instead of its type's (`size_guide`). */
  sizeGuide: SizeGuide | null;
  /** This product's own shipping line, instead of the site's (`shipping_note`). */
  shippingNote: string | null;
}

export interface Product {
  id: string;
  handle: string;
  title: string;
  description: string;
  /** The description as written in Shopify (headings, lists), already cleaned for the page. */
  descriptionHtml?: string;
  details?: ProductDetails | null;
  /** Who it is made for, from Shopify's category field "Target gender": "Unisex", "Women's"... */
  audience?: string[];
  colors?: ProductColor[];
  /** Name of the product's show/collection, for labels ("Stephen A. Smith"). */
  collectionLabel?: string | null;
  /** The product's category ("Hoodie", "Tee"...): Shopify's product type. */
  productType: string;
  availableForSale: boolean;
  /** The garment on its own, first angle. This is what cards show by default. */
  featuredImage: CatalogImage;
  /** Shown when a card is hovered: the product's second image in Shopify (the asset pipeline puts its on-model photo there). */
  hoverImage?: CatalogImage | null;
  /** The product's images in their Shopify order; cards turn them into a carousel. */
  images: CatalogImage[];
  options: ProductOption[];
  variants: ProductVariant[];
  price: Money;
  model3d?: Model3D | null;
  /** Handles of the collections this product belongs to. */
  collections: string[];
  tags: string[];
  /** Average stars and number of reviews (Judge.me, through Shopify's rating fields); null with none. */
  rating?: Rating | null;
}

export type TileTheme = "cream" | "dark" | "sand";

/** How a collection looks on its home page tile (custom fields `tile_*`). */
export interface CollectionTile {
  /** One entry per row of the big title. */
  title: string[];
  /** The tile's own photo (custom field `tile_image`); without one the tile shows a product. */
  image: CatalogImage | null;
  /** Optional second photo: the tile becomes a two-photo composition. */
  secondaryImage?: CatalogImage | null;
  theme?: TileTheme | null;
}

/** A collection's slide in the home hero (custom fields `hero_*`): only the ones with a photo have one. */
export interface CollectionHero {
  image: CatalogImage;
  /** Photo for phones; without it the wide one is cropped to its centre. */
  mobileImage: CatalogImage | null;
  kicker: string | null;
  /** One entry per row of the big title; the last one is gold. */
  title: string[];
  cta: string | null;
}

export interface Collection {
  handle: string;
  title: string;
  description: string;
  /** Name in the navigation and on the tile label (custom field `short_title`). */
  shortTitle?: string | null;
  /** Order in the navigation and on the home page, lowest first (custom field `position`). */
  position?: number | null;
  /** The collection's own image in Shopify. */
  image?: CatalogImage | null;
  tile?: CollectionTile | null;
  hero?: CollectionHero | null;
  /** Messages for the bar above the navigation (custom field `announcement`), as typed in Shopify. */
  announcements?: string[];
}
