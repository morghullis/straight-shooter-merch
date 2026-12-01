// The live site must be open to search engines and AI assistants; deploy previews must not be. Until
// 2026-12-01 a "noindex" header (and SITE_PREVIEW=1 in every context) kept the real shop out of Google.
import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

test("netlify.toml sends no noindex header to every page", () => {
  const toml = readFileSync(new URL("../netlify.toml", import.meta.url), "utf8");
  assert.doesNotMatch(toml, /^\s*X-Robots-Tag\s*=.*noindex/im, "a site-wide noindex header would hide the live shop from search engines");
});

test("robots.txt welcomes search engines and AI assistants on the live site", async () => {
  delete process.env.SITE_PREVIEW;
  const { default: robots } = await import(`../src/app/robots.ts?live=${Date.now()}`);
  const { rules, sitemap } = robots();
  const list = Array.isArray(rules) ? rules : [rules];
  const agents = list.flatMap((r: { userAgent?: string | string[] }) => [r.userAgent ?? []].flat());
  for (const bot of ["*", "GPTBot", "OAI-SearchBot", "ClaudeBot", "PerplexityBot", "Google-Extended"]) assert.ok(agents.includes(bot), `${bot} is named`);
  assert.ok(list.every((r: { allow?: string | string[] }) => [r.allow ?? []].flat().includes("/")), "every rule allows the site");
  assert.match(String(sitemap), /\/sitemap\.xml$/);
});
