import "server-only";

/**
 * Asks GitHub to start a workflow (a `repository_dispatch` event) when GITHUB_DISPATCH_TOKEN and
 * GITHUB_DISPATCH_REPO are set. Never throws: a workflow that is not started now still runs on its
 * own schedule. Returns whether GitHub took the request.
 */
export async function dispatchWorkflow(event: string, payload: Record<string, string>): Promise<boolean> {
  const token = process.env.GITHUB_DISPATCH_TOKEN;
  const repo = process.env.GITHUB_DISPATCH_REPO;
  if (!token || !repo || !/^[\w.-]+\/[\w.-]+$/.test(repo)) return false;
  try {
    const res = await fetch(`https://api.github.com/repos/${repo}/dispatches`, {
      method: "POST",
      headers: {
        Authorization: `Bearer ${token}`,
        Accept: "application/vnd.github+json",
        "X-GitHub-Api-Version": "2022-11-28",
      },
      body: JSON.stringify({ event_type: event, client_payload: payload }),
      signal: AbortSignal.timeout(10_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
