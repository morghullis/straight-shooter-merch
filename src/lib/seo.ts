import { site } from "@/config/site";

/** Deploy previews (SITE_PREVIEW=1 on Netlify's preview contexts) stay out of search engines. */
export const isPreviewDeploy = process.env.SITE_PREVIEW === "1";

/** An address on the site's public domain, for sitemaps, structured data and llms.txt. */
export function absoluteUrl(path: string): string {
  return new URL(path, site.url).toString();
}

/** Pages with nothing for search engines: the account, the API, search results. */
export const PRIVATE_PATHS = ["/account", "/api/", "/search"];

/**
 * AI assistants' crawlers, named in robots.txt so the invitation is explicit: ChatGPT (search,
 * browsing, training), Claude, Perplexity, Google Gemini, Apple Intelligence, Meta AI, Amazon, DuckDuckGo
 * and Common Crawl (the open dataset many models learn from).
 */
export const AI_CRAWLERS = [
  "GPTBot",
  "OAI-SearchBot",
  "ChatGPT-User",
  "ClaudeBot",
  "Claude-SearchBot",
  "Claude-User",
  "anthropic-ai",
  "PerplexityBot",
  "Perplexity-User",
  "Google-Extended",
  "Applebot",
  "Applebot-Extended",
  "meta-externalagent",
  "Amazonbot",
  "DuckAssistBot",
  "CCBot",
];
