import "server-only";

/**
 * v2 hook: post to Slack #builds when a tool is published.
 * Kept as a no-op so call sites are already in place.
 */
export async function notifyToolPublished(_tool: { name: string; slug: string; tagline: string }) {
  // if (process.env.SLACK_BUILDS_WEBHOOK_URL) await fetch(process.env.SLACK_BUILDS_WEBHOOK_URL, { ... })
}
