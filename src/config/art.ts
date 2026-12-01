/**
 * Brand artwork generated with Meshy (stamps, tape, screen-print illustrations and
 * textures). Dimensions are the real file sizes so images reserve their space.
 */

export interface ArtAsset {
  src: string;
  width: number;
  height: number;
}

export const art = {
  // The logo: pink silhouette, "The Stephen A. Smith" in white, "Straight Shooter Shop" in orange,
  // made for a dark background (source: assets-src/brand/2026-11-silhouette/logo-v2-original.webp,
  // transparent already; cropped to the artwork).
  logo: { src: "/images/brand/logo-stephen-a.webp", width: 1824, height: 1068 },
  // The tape at 60% of its source (assets-src/art/tape-gold.webp), made by tools/art/web-sizes.py. It is a
  // CSS border-image, so next/image never resizes it; its slices in globals.css follow this size.
  tape: { src: "/images/art/tape-gold-sm.webp", width: 903, height: 157 },
  stampOnAir: { src: "/images/art/stamp-on-air.webp", width: 700, height: 424 },
  stampBlasphemous: { src: "/images/art/stamp-blasphemous.webp", width: 700, height: 312 },
  stickerOfficial: { src: "/images/art/sticker-official.webp", width: 600, height: 604 },
  // Meshy (nano-banana-pro, 2026-11): an empty gold ticket with a torn-off stub; the coupon's side tab writes on it.
  ticket: { src: "/images/art/ticket-gold.webp", width: 320, height: 491 },
  mic: { src: "/images/art/art-mic.webp", width: 394, height: 805 },
  capitol: { src: "/images/art/art-capitol.webp", width: 800, height: 788 },
  table: { src: "/images/art/art-table.webp", width: 800, height: 776 },
  paper: { src: "/images/art/tex-paper.webp", width: 1200, height: 896 },
  concrete: { src: "/images/art/tex-concrete.webp", width: 1376, height: 768 },
} as const satisfies Record<string, ArtAsset>;

export type ArtKey = keyof typeof art;

/**
 * The cart flame: a flame printed with a worn rubber stamp (Meshy, round 4), white on transparent, and
 * its bright core as a second mask. Used as CSS masks (see `.cart-flame` in globals.css). 128px.
 */
export const flameArt = {
  body: "/images/icons/flame.webp",
  core: "/images/icons/flame-core.webp",
} as const;
