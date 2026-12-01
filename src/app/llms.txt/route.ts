import { buildLlmsTxt } from "@/lib/llms-txt";

/** /llms.txt: the shop summarised for AI assistants (ChatGPT, Claude, Perplexity, Gemini...). */
export async function GET() {
  return new Response(await buildLlmsTxt(), {
    headers: { "Content-Type": "text/plain; charset=utf-8" },
  });
}
