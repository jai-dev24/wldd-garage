import "server-only";
import { createClient } from "@/lib/supabase/server";
import type { Database } from "@/lib/supabase/database.types";
import { guideKind, parseGuideFiles, type GuideItem, type GuideKind } from "@/lib/guide";

export type ToolCardRow = Database["public"]["Views"]["tool_cards"]["Row"];

// Columns cards need (skip the tsvector).
const CARD_COLUMNS =
  "id, slug, name, tagline, type, category, tags, status, live_url, repo_url, repo_stars, owner_id, owner_name, owner_avatar, upvote_count, use_count, comment_count, views_7d, opens_30d, popularity, created_at, last_activity_at, is_hidden";

export async function searchTools(q: string | null, category: string | null) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("search_tools", {
    q: q ?? undefined,
    p_category: category ?? undefined,
    p_limit: 60,
  });
  if (error) throw error;
  return (data ?? []) as ToolCardRow[];
}

export async function getHomeRails() {
  const supabase = await createClient();
  const weekAgo = new Date(Date.now() - 7 * 86400_000).toISOString();

  const [fresh, popular, building, all] = await Promise.all([
    supabase
      .from("tool_cards")
      .select(CARD_COLUMNS)
      .eq("is_hidden", false)
      .neq("status", "archived")
      .gte("created_at", weekAgo)
      .order("created_at", { ascending: false })
      .limit(8),
    supabase
      .from("tool_cards")
      .select(CARD_COLUMNS)
      .eq("is_hidden", false)
      .eq("status", "live")
      .order("use_count", { ascending: false })
      .order("popularity", { ascending: false })
      .limit(6),
    supabase
      .from("tool_cards")
      .select(CARD_COLUMNS)
      .eq("is_hidden", false)
      .in("status", ["building", "idea"])
      .order("last_activity_at", { ascending: false })
      .limit(6),
    supabase
      .from("tool_cards")
      .select(CARD_COLUMNS)
      .eq("is_hidden", false)
      .neq("status", "archived")
      .order("popularity", { ascending: false })
      .limit(60),
  ]);

  for (const r of [fresh, popular, building, all]) if (r.error) throw r.error;
  return {
    fresh: (fresh.data ?? []) as ToolCardRow[],
    popular: (popular.data ?? []) as ToolCardRow[],
    building: (building.data ?? []) as ToolCardRow[],
    all: (all.data ?? []) as ToolCardRow[],
  };
}

export async function getCategoryCounts() {
  const supabase = await createClient();
  const { data } = await supabase.from("tools").select("category").eq("is_hidden", false).neq("status", "archived");
  const counts: Record<string, number> = {};
  for (const r of data ?? []) counts[r.category] = (counts[r.category] ?? 0) + 1;
  return counts;
}

export async function getToolPage(slug: string, viewerId: string) {
  const supabase = await createClient();
  const { data: tool } = await supabase.from("tools").select("*").eq("slug", slug).maybeSingle();
  if (!tool) return null;

  const [builders, stats, myUpvote, myUse, comments, users, forkedFrom] = await Promise.all([
    supabase
      .from("tool_builders")
      .select("profile:profiles(id, name, avatar_url, team, role)")
      .eq("tool_id", tool.id)
      .order("added_at"),
    supabase
      .from("tool_cards")
      .select("upvote_count, use_count, views_7d, opens_30d")
      .eq("id", tool.id)
      .single(),
    supabase.from("upvotes").select("tool_id").eq("tool_id", tool.id).eq("user_id", viewerId).maybeSingle(),
    supabase.from("uses").select("tool_id").eq("tool_id", tool.id).eq("user_id", viewerId).maybeSingle(),
    supabase
      .from("comments")
      .select("id, body, created_at, deleted_at, parent_id, author:profiles(id, name, avatar_url)")
      .eq("tool_id", tool.id)
      .order("created_at"),
    supabase
      .from("uses")
      .select("user:profiles(id, name, avatar_url)")
      .eq("tool_id", tool.id)
      .order("created_at", { ascending: false })
      .limit(12),
    tool.forked_from_id
      ? supabase.from("tools").select("slug, name").eq("id", tool.forked_from_id).maybeSingle()
      : Promise.resolve({ data: null }),
  ]);

  const shots = tool.screenshot_paths.length
    ? (await supabase.storage.from("screenshots").createSignedUrls(tool.screenshot_paths, 3600)).data ?? []
    : [];
  const flowFileUrl = tool.flow_file_path
    ? (await supabase.storage.from("flows").createSignedUrl(tool.flow_file_path, 3600, { download: true })).data
        ?.signedUrl ?? null
    : null;

  const guide = await signGuideFiles(supabase, parseGuideFiles(tool.guide_files));

  const builderList = (builders.data ?? []).map((b) => b.profile).filter((p): p is NonNullable<typeof p> => Boolean(p));

  return {
    tool,
    builders: builderList,
    stats: stats.data ?? { upvote_count: 0, use_count: 0, views_7d: 0, opens_30d: 0 },
    upvoted: Boolean(myUpvote.data),
    using: Boolean(myUse.data),
    comments: comments.data ?? [],
    users: (users.data ?? []).map((u) => u.user).filter((u): u is NonNullable<typeof u> => Boolean(u)),
    screenshots: shots.map((s) => s.signedUrl).filter((u): u is string => Boolean(u)),
    flowFileUrl,
    guide,
    forkedFrom: forkedFrom.data,
  };
}

export type SignedGuideItem = GuideItem & { href: string | null; viewKind: GuideKind };

/** Signed URLs for setup guide files. Media/PDF/images open inline; docs download with their real name. */
async function signGuideFiles(
  supabase: Awaited<ReturnType<typeof createClient>>,
  items: GuideItem[],
): Promise<SignedGuideItem[]> {
  return Promise.all(
    items.map(async (item) => {
      const viewKind = guideKind(item);
      if (item.kind === "link") return { ...item, href: item.url, viewKind };
      const inline = ["pdf", "audio", "video", "image"].includes(viewKind);
      const { data } = await supabase.storage
        .from("guides")
        .createSignedUrl(item.path, 3600, inline ? undefined : { download: item.name });
      return { ...item, href: data?.signedUrl ?? null, viewKind };
    }),
  );
}
