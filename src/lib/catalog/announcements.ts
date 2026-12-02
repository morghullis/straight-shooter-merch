import { copy } from "@/config/copy";
import { formatMoney } from "@/lib/format";

import { saleOf } from "./discounts";
import type { Collection, Money, Product } from "./types";

/**
 * The messages of the bar above the navigation. They come from Shopify: each collection's "Top bar
 * messages" (custom field `announcement`), and, for a collection without any, its discount when
 * everything in it has one. Pure functions, tested in tests/announcements.test.ts.
 */

export interface Announcement {
  text: string;
  href: string;
}

export interface Sale {
  percent: number;
  /** Not the same on everything. */
  upTo: boolean;
  /** The sticker of the biggest discount, when it has one. */
  sticker: string | null;
}

/** Where a message says how much is off. */
const DISCOUNT = "{discount}";
/** Where a message says from how much shipping is free (an amount typed in its place is updated too). */
const FREE_SHIPPING = "{free_shipping}";
const FREE_SHIPPING_WORDS = /free shipping/i;
/** The amount that follows the words "free shipping" in the same sentence, close by ("…on orders of $99 or more"). */
const AMOUNT_AFTER = /(free shipping\b[^.!?\n$]{0,40}?)\$\s?\d[\d,]*(?:\.\d{1,2})?/i;

/**
 * Shopify's free shipping today, for the bar: the lowest order total of the store's active automatic
 * free-shipping discount (`undefined` when it could not be read: messages stay as typed; `null` when
 * there is none: the free-shipping message hides).
 */
export type FreeShipping = Money | null | undefined;

/** A free-shipping message with Shopify's current minimum in it; null when the store has no free shipping now. */
export function withFreeShipping(text: string, freeShipping: FreeShipping): string | null {
  const placeholder = text.includes(FREE_SHIPPING);
  if (!placeholder && !FREE_SHIPPING_WORDS.test(text)) return text;
  if (freeShipping === undefined) return placeholder ? null : text;
  if (freeShipping === null) return null;
  if (!(Number(freeShipping.amount) > 0)) return copy.announcements.freeShippingEveryOrder;
  const amount = formatMoney(freeShipping.amount, freeShipping.currencyCode).replace(/\.00$/, "");
  if (placeholder) return text.replaceAll(FREE_SHIPPING, amount);
  // A free-shipping message with no amount would promise it on every order: it hides instead.
  return AMOUNT_AFTER.test(text) ? text.replace(AMOUNT_AFTER, (_, lead: string) => `${lead}${amount}`) : null;
}

type ForSale = Pick<Product, "availableForSale" | "variants">;

/** How much is off in a list of products; null when nothing is. `all` when every product on sale has something off. */
export function listSale(products: ForSale[]): (Sale & { all: boolean }) | null {
  const sales = products.filter((p) => p.availableForSale).map(saleOf);
  const found = sales.filter((s) => s !== null);
  if (!found.length) return null;
  const percent = Math.max(...found.map((s) => s.percent));
  const all = found.length === sales.length;
  const sticker = found.find((s) => s.percent === percent)?.sticker ?? null;
  return { percent, upTo: !all || found.some((s) => s.upTo || s.percent !== percent), sticker, all };
}

const discountText = (sale: Sale) => copy.product.percentOff(sale.percent, sale.upTo);

/**
 * A collection's own messages, `{discount}` filled in; one that names a discount hides when there is none.
 * A free-shipping message says Shopify's current minimum, and hides when there is no free shipping.
 */
function ownMessages(collection: Collection, sale: Sale | null, freeShipping: FreeShipping): string[] {
  return (collection.announcements ?? []).flatMap((typed) => {
    const text = withFreeShipping(typed, freeShipping);
    if (text === null) return [];
    if (!text.includes(DISCOUNT)) return [text];
    return sale ? [text.replaceAll(DISCOUNT, discountText(sale))] : [];
  });
}

/**
 * Every message, in the collections' order. `everything` is the handle of the collection with the whole
 * store: when all of it is on sale that is the one message, instead of one per collection.
 */
export function announcementsOf(
  list: { collection: Collection; products: ForSale[] }[],
  everything: string,
  freeShipping: FreeShipping = undefined,
): Announcement[] {
  const sales = new Map(list.map(({ collection, products }) => [collection.handle, listSale(products)]));
  const storeSale = sales.get(everything)?.all ?? false;

  const messages = list.flatMap(({ collection }) => {
    const sale = sales.get(collection.handle) ?? null;
    const href = `/collections/${collection.handle}`;
    const own = ownMessages(collection, sale, freeShipping);
    if (own.length || collection.announcements?.length) return own.map((text) => ({ text, href }));
    if (!sale?.all) return [];
    if (collection.handle === everything) return [{ text: copy.announcements.everything(discountText(sale)), href }];
    return storeSale ? [] : [{ text: copy.announcements.collection(discountText(sale), collection.shortTitle || collection.title), href }];
  });
  return messages.filter((m, i) => messages.findIndex((o) => o.text.toLowerCase() === m.text.toLowerCase()) === i);
}
