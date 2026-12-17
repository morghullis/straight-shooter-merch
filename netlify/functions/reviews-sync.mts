/**
 * Keeps the reviews on the site in step with Judge.me. Every 10 minutes it compares each product's
 * review count (Shopify's `reviews.rating_count`, which Judge.me updates) with the count in the
 * store's field `custom.reviews` (what the site shows). When they differ, and once an hour in any case
 * (a store review or an edited review changes no product count), it asks GitHub to run the reviews
 * sync (.github/workflows/reviews-sync.yml → tools/pipeline/reviews-sync.mjs), which copies the
 * reviews into `custom.reviews` with the Admin API. The site itself never holds Admin credentials.
 *
 * Uses the site's Shopify settings and GITHUB_DISPATCH_TOKEN / GITHUB_DISPATCH_REPO (set for the
 * asset pipeline). Netlify runs scheduled functions on the published deploy only.
 */

const domain = process.env.SHOPIFY_STORE_DOMAIN;
const token = process.env.SHOPIFY_STOREFRONT_ACCESS_TOKEN;
const apiVersion = process.env.SHOPIFY_API_VERSION || "2026-07";
const tokenHeader = token?.startsWith("shpat_") ? "Shopify-Storefront-Private-Token" : "X-Shopify-Storefront-Access-Token";

interface Counts {
  products: { nodes: { handle: string; ratingCount: { value: string } | null }[] };
  shop: { reviews: { value: string } | null };
}

const QUERY = /* GraphQL */ `
  query ReviewCounts {
    products(first: 250) { nodes { handle ratingCount: metafield(namespace: "reviews", key: "rating_count") { value } } }
    shop { reviews: metafield(namespace: "custom", key: "reviews") { value } }
  }
`;

/** True when a product's review count on Shopify differs from the one the site shows. */
export function countsDiffer(data: Counts): boolean {
  let shown: Record<string, { count?: unknown }> = {};
  try {
    const parsed = JSON.parse(data.shop.reviews?.value ?? "null") as { products?: Record<string, { count?: unknown }> } | null;
    shown = parsed?.products ?? {};
  } catch {
    return true;
  }
  return data.products.nodes.some((p) => {
    const actual = Number.parseInt(p.ratingCount?.value ?? "0", 10) || 0;
    const listed = Number(shown[p.handle]?.count ?? 0) || 0;
    return actual !== listed;
  });
}

async function readCounts(): Promise<Counts | null> {
  if (!domain || !token) return null;
  const res = await fetch(`https://${domain}/api/${apiVersion}/graphql.json`, {
    method: "POST",
    headers: { "Content-Type": "application/json", [tokenHeader]: token },
    body: JSON.stringify({ query: QUERY }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) return null;
  const json = (await res.json()) as { data?: Counts };
  return json.data ?? null;
}

async function startSync(reason: string) {
  const githubToken = process.env.GITHUB_DISPATCH_TOKEN;
  const repo = process.env.GITHUB_DISPATCH_REPO;
  if (!githubToken || !repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) {
    console.log("reviews: sync needed but GITHUB_DISPATCH_TOKEN / GITHUB_DISPATCH_REPO are not set");
    return;
  }
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
      method: "POST",
      headers: { Authorization: `Bearer ${githubToken}`, Accept: "application/vnd.github+json", "X-GitHub-Api-Version": "2022-11-28" },
      body: JSON.stringify({ event_type: "reviews-sync", client_payload: { reason } }),
      signal: AbortSignal.timeout(10_000),
    });
    console.log(`reviews: sync asked (${reason}), GitHub answered ${res.status}`);
  } catch {
    console.log(`reviews: sync asked (${reason}), GitHub did not answer; the next check asks again`);
  }
}

export default async function checkReviews() {
  // The run in the first 10 minutes of each hour syncs whatever the counts say.
  const hourly = new Date().getUTCMinutes() < 10;
  let data: Counts | null = null;
  try {
    data = await readCounts();
  } catch {
    // Shopify did not answer: the hourly run, or the next check, will catch up.
  }
  if (hourly) await startSync("hourly");
  else if (data && countsDiffer(data)) await startSync("counts changed");
  else console.log(data ? "reviews: up to date" : "reviews: counts could not be read");
  return new Response(null, { status: 204 });
}

export const config = { schedule: "*/10 * * * *" };
