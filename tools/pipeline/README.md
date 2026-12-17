# Asset pipeline

Shopify holds the catalog **and** everything the storefront shows about a product. The site reads each
product's art from its custom fields (namespace `custom`), so a product created in Shopify appears on the
site with the site's look, without touching the code.

| Field | Owner | What the site does with it |
| --- | --- | --- |
| `turntable` (list of images) | product | a record of the views the pipeline made, front and back (they are also added to the product's images, which is what the site shows) |
| `on_model_image` (image) | product | a record of the on-model photo the pipeline made (the site's hover is the product's **second image**, where the pipeline puts it) |
| `model_3d`, `model_3d_hd` (GLB files) | product | 3D viewer on the product page (light / detailed) |
| `model_3d_view` (JSON `{ "fit": 2.35, "yaw": 0 }`) | product | how the model sits on stage |
| `asset_pipeline` (JSON, private) | product | written by the pipeline: state, the merchant photos it started from, the images it made, attempts, last error |
| `short_title` | collection | name in the navigation and on the home tile |
| `tile_title` (one row per line), `tile_image`, `tile_image_secondary`, `tile_theme` (`cream`/`dark`/`sand`) | collection | the collection's home tile |
| `position` | collection | order in the navigation, footer and home tiles |
| `announcement` | collection | messages for the bar above the navigation (`{discount}` = its current discount) |
| `hero_image`, `hero_image_mobile`, `hero_title`, `hero_kicker`, `hero_cta` | collection | its slide in the home hero |

**What the site shows is the product in Shopify:** its images in the order they have in the admin (the first one is the card's picture, **the second one shows on hover**, the first six are its carousel), its title, price, variants and stock. Change, add, remove or reorder the images in Shopify and the site follows at once (the products webhook refreshes it). **A new product is on sale at once:** as soon as it is published on the Headless channel (with stock) it shows with its own photos and can be bought; the pipeline adds its front and back views and its on-model photo in the background, placed first among its images, and the site shows them when they are ready. Reorder or delete them in Shopify like any image.

Without art a product still shows, with the photos uploaded to it in Shopify; a collection without a tile
photo shows its first product. Product type (`Hoodie`, `Tee`...) is the category the showroom labels with;
the tag `featured` puts a product in the home page's featured row. The 3D showroom shows the most viewed product of each category; `showroom` makes a product its category's pick and `no-showroom` keeps it out.

## New and changed products: automatic

`generate.mjs` makes a product's art from its own photos in Shopify:

1. Meshy image to image: the product alone, straight on, on a plain background, from its photos (up to 4: the main one and any just added) (12 credits)
2. Meshy image to 3D: Meshy 7.1, 2K texture, standard geometry, PBR (30 credits): light and quick, plenty for the web model, the detail model and the renders. `MESHY_3D_MODEL` (`meshy-6-lite` = 15 credits), `MESHY_TEXTURE` and `MESHY_GEOMETRY` change it
3. Meshy image to image: the on-model photo shown on hover, a generic model (never a real person) (12 credits)
4. the GLB optimised (web + detail) and rendered on sand **from the front and the back only**, with `../3d`; a product tagged `back-print` (graphic on the back) shows its back first and faces the 3D viewer with its back
5. everything uploaded to Shopify Files: the first view, the on-model photo (2nd = the hover) and the other view lead the product's images, the images of an earlier run are taken off the product (they stay in Files) and the fields are filled in

So about **54 credits per product**. A product runs when:

- it is new (has photos and no 3D model yet);
- **a photo is added to it**: the pipeline records which of the merchant's photos it used (its own images do not count), so a new one makes it redo the product with it. The same file uploaded again does not count, and it waits until the photos have been left alone for 10 minutes, so a product still being edited is made once;
- it is tagged **`regenerate-assets`** (the tag is removed when done).

Editing a title, price, stock or description never spends credits, and removing a photo does not
trigger a run. A product tagged `no-3d` is left alone, as is one that failed 3 times with the same
photos (add a photo or the tag to retry). The pipeline stops when Meshy's balance would drop below
`MESHY_MIN_BALANCE` (default 100).

It runs in the GitHub Action `.github/workflows/product-assets.yml`, which first takes a quick look at
the store (plain Node, nothing installed, no credits) and only installs the 3D tools and calls Meshy
when a product needs it. It starts:

- **right away** when the storefront's products webhook asks for it: the site needs
  `GITHUB_DISPATCH_TOKEN` (see below). This is the trigger to rely on;
- by hand from the Actions tab (give handles to redo exactly those products);
- on a schedule, as a safety net only: it asks for every 5 minutes, but GitHub delays and drops
  scheduled runs when it is busy, and here it ran every 3 to 5 hours.

The Action needs, in the repository settings:

- secrets `SHOPIFY_CLIENT_ID`, `SHOPIFY_CLIENT_SECRET` (the Dev Dashboard app) and `MESHY_API_KEY`
- variable `SHOPIFY_STORE_DOMAIN` (`your-store.myshopify.com`)

**Set up on 2026-10-24** (verified: a Shopify edit started the Action 5 seconds later). The token
`straight-shooter-dispatch` (only this repository, Contents read and write) **expires on
2027-10-23**: renew it in GitHub (Settings → Developer settings → Fine-grained tokens) and replace the
value on Netlify before then. If it lapses nothing breaks, new photos just wait for the schedule.

For the immediate start (without it a new photo can wait hours for the schedule), the site (Netlify) needs
`GITHUB_DISPATCH_TOKEN` (a fine-grained token with *Contents: read and write* on this repository) and
`GITHUB_DISPATCH_REPO` (`owner/name`).

## Discount stickers: automatic

`stickers.mjs` gives every automatic discount its own sticker, in the colours of a product it covers: Meshy (nano-banana-pro, 9 credits) makes the art without text on a flat magenta background, the script cuts it out, checks it (whole, round, with an empty black centre) and puts it in Shopify Files; the store's field `custom.discount_stickers` keeps it by the discount's name. The site writes the percentage on it, so changing the percentage costs nothing. A picture that fails the checks is made once more (9 more credits); after two the site keeps its plain label. Remove an entry from the field to have it made again.

It reads the discounts from the site (`/api/discounts`) and runs in the same Action, with the same `MESHY_MIN_BALANCE` reserve: on any product change, on the schedule, and at once when a discount changes if the app has the `read_discounts` scope (its webhook).

## Scripts

Run from this folder with Node 20+, after `npm install` in `../3d` and at the repository root. Locally the
credentials come from `PIPELINE_ENV_FILE` (default `./.env`, ignored by git): `SHOPIFY_STORE_DOMAIN`,
`SHOPIFY_CLIENT_ID`, `SHOPIFY_CLIENT_SECRET`, `MESHY_API_KEY`.

| Script | What it does |
| --- | --- |
| `node define-metafields.mjs` | Creates the field definitions above in the store (safe to run again). |
| `node generate.mjs --dry-run` | Lists every product and what the pipeline would do with it. |
| `node generate.mjs --check` | Counts the products that need a run (the Action's first step; needs no 3D tools). |
| `node generate.mjs [handle ...] [--max n]` | Processes the products that need it (or exactly these). |
| `node generate.mjs <handle> --from-glb file.glb --local out/` | Optimises and renders a GLB into `out/` without Meshy or Shopify: a free test. |
| `node generate.mjs <handle> --from-glb file.glb` | Redoes a product's art from a GLB you made or fixed by hand (no credits). |
| `node reviews-sync.mjs [--dry-run]` | Copies the Judge.me reviews the site shows into the store's field `custom.reviews` (only stars, words, first name and last initial, date, product), when they changed. Run by the *Reviews sync* Action. |
| `node stickers.mjs [--check]` | Makes the stickers of the discounts that have none (`--check` only counts them). |
| `node coupon-sync.mjs [--dry-run]` | Keeps what is on offer out of the coupon codes (tag `auto-discounted`, collection Coupon eligible). No credits. |
| `node import-site-assets.mjs site-assets.json` | Moved the site's existing art into Shopify (done once; `site-assets.json` is what it imported). |
| `node register-webhooks.mjs https://your-site` | Points the store's product and collection webhooks at the site. `--list` shows them. |

The app's Admin access needs: products, files, publications and metafield definitions (read and write).
