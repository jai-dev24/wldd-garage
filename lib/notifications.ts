import "server-only";
import { createClient } from "@/lib/supabase/server";

export type NotificationKind =
  | "comment"
  | "reply"
  | "use"
  | "upvote"
  | "builder_added"
  | "wish_claimed"
  | "wish_done"
  | "wish_voted";

export type InboxItem = {
  id: number;
  kind: NotificationKind;
  created_at: string;
  read_at: string | null;
  actor: { id: string; name: string; avatar_url: string | null } | null;
  tool: { slug: string; name: string } | null;
  request: { id: string; title: string } | null;
  comment: { body: string; deleted_at: string | null } | null;
};

const SELECT = `id, kind, created_at, read_at,
  actor:profiles!notifications_actor_id_fkey(id, name, avatar_url),
  tool:tools(slug, name),
  request:requests(id, title),
  comment:comments(body, deleted_at)`;

export async function getUnreadCount(userId: string) {
  const supabase = await createClient();
  const { count } = await supabase
    .from("notifications")
    .select("id", { count: "exact", head: true })
    .eq("recipient_id", userId)
    .is("read_at", null);
  return count ?? 0;
}

export async function getInbox(userId: string, limit = 50) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .select(SELECT)
    .eq("recipient_id", userId)
    .order("created_at", { ascending: false })
    .order("id", { ascending: false })
    .limit(limit);
  return (data ?? []) as unknown as InboxItem[];
}

export const KIND_EMOJI: Record<NotificationKind, string> = {
  comment: "💬",
  reply: "↩️",
  use: "🧰",
  upvote: "⬆️",
  builder_added: "🤝",
  wish_claimed: "🙋",
  wish_done: "🎉",
  wish_voted: "➕",
};

/** One line describing what happened, without the actor's name (shown separately). */
export function describe(n: InboxItem): { text: string; target: string | null } {
  const tool = n.tool?.name ?? "a tool";
  const wish = n.request?.title ? `“${n.request.title}”` : "your wish";
  switch (n.kind) {
    case "comment":
      return { text: "commented on", target: tool };
    case "reply":
      return { text: "replied to you on", target: tool };
    case "use":
      return { text: "started using", target: tool };
    case "upvote":
      return { text: "upvoted", target: tool };
    case "builder_added":
      return { text: "added you as a builder on", target: tool };
    case "wish_claimed":
      return { text: "picked up your wish", target: wish };
    case "wish_voted":
      return { text: "wants this too:", target: wish };
    case "wish_done":
      return { text: n.tool ? `finished ${wish} with` : `marked ${wish} done`, target: n.tool ? tool : null };
  }
}

/** Where clicking a notification goes. */
export function hrefFor(n: InboxItem) {
  if (n.kind.startsWith("wish_") && !(n.kind === "wish_done" && n.tool)) return "/requests";
  if (n.tool) return `/tools/${n.tool.slug}${n.kind === "comment" || n.kind === "reply" ? "#comments" : ""}`;
  return "/me";
}
