import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Pencil } from "lucide-react";
import { EmptyState, ToolGrid } from "@/components/tool-card";
import { UserAvatar } from "@/components/user-avatar";
import { requireUser } from "@/lib/auth";
import type { ToolCardRow } from "@/lib/queries";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Builder" };

const CARD =
  "id, slug, name, tagline, type, category, tags, status, live_url, repo_url, repo_stars, owner_id, owner_name, owner_avatar, upvote_count, use_count, comment_count, views_7d, opens_30d, popularity, created_at, last_activity_at, is_hidden";

export default async function PersonPage({ params }: PageProps<"/people/[id]">) {
  const { id } = await params;
  const viewer = await requireUser();
  if (!/^[0-9a-f-]{36}$/i.test(id)) notFound();
  const supabase = await createClient();

  const { data: person } = await supabase
    .from("profiles")
    .select("id, name, email, avatar_url, team, role, bio, slack_handle, created_at")
    .eq("id", id)
    .maybeSingle();
  if (!person) notFound();

  const [{ data: builderRows }, { data: useRows }, { data: claimed }] = await Promise.all([
    supabase.from("tool_builders").select("tool_id").eq("profile_id", id),
    supabase.from("uses").select("tool_id").eq("user_id", id),
    supabase.from("requests").select("id, title, status").eq("claimed_by", id).order("updated_at", { ascending: false }),
  ]);

  const builtIds = (builderRows ?? []).map((r) => r.tool_id);
  const usedIds = (useRows ?? []).map((r) => r.tool_id);
  const [{ data: built }, { data: used }] = await Promise.all([
    builtIds.length ? supabase.from("tool_cards").select(CARD).in("id", builtIds).order("created_at", { ascending: false }) : Promise.resolve({ data: [] }),
    usedIds.length ? supabase.from("tool_cards").select(CARD).in("id", usedIds).eq("is_hidden", false).order("popularity", { ascending: false }) : Promise.resolve({ data: [] }),
  ]);

  const tools = (built ?? []) as ToolCardRow[];
  const shipped = tools.filter((t) => t.status === "live");
  const wip = tools.filter((t) => t.status === "building" || t.status === "idea");
  const archived = tools.filter((t) => t.status === "archived");
  const isMe = viewer.id === id;

  return (
    <div className="space-y-10">
      <header className="flex flex-col gap-5 sm:flex-row sm:items-center">
        <UserAvatar name={person.name} src={person.avatar_url} className="size-24 shadow-chunky" />
        <div className="flex-1 space-y-1">
          <h1 className="font-heading text-4xl font-extrabold tracking-tight">{person.name}</h1>
          <p className="text-muted-foreground">{[person.role, person.team].filter(Boolean).join(" · ") || "WLDD"}</p>
          {person.bio && <p className="max-w-2xl pt-1">{person.bio}</p>}
          <p className="pt-1 text-sm text-muted-foreground">
            {person.email}
            {person.slack_handle ? ` · Slack @${person.slack_handle.replace(/^@/, "")}` : ""}
          </p>
        </div>
        <div className="flex gap-3">
          <Stat n={shipped.length} label="shipped" />
          <Stat n={wip.length} label="in progress" />
          <Stat n={usedIds.length} label="uses" />
        </div>
      </header>
      {isMe && (
        <Link href="/people/me/edit" className="inline-flex items-center gap-1.5 text-sm font-medium underline">
          <Pencil className="size-3.5" /> Edit your profile
        </Link>
      )}

      <Section title="🟢 Shipped" tools={shipped} empty={isMe ? "Nothing live yet. You know what to do." : "Nothing live yet."} />
      <Section title="🔨 Building" tools={wip} empty="No works in progress." />
      {archived.length > 0 && <Section title="🪦 Archived" tools={archived} empty="" />}
      <Section title="🧰 Uses" tools={(used ?? []) as ToolCardRow[]} empty="Hasn't marked any tools as used." />

      {(claimed ?? []).length > 0 && (
        <section className="space-y-3">
          <h2 className="font-heading text-2xl font-bold">🙋 Wishlist items claimed</h2>
          <ul className="space-y-2">
            {claimed!.map((r) => (
              <li key={r.id} className="flex items-center gap-2 text-sm">
                <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{r.status}</span>
                <Link href={`/requests#${r.id}`} className="hover:underline">
                  {r.title}
                </Link>
              </li>
            ))}
          </ul>
        </section>
      )}
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="min-w-20 rounded-xl border-2 border-foreground bg-card px-3 py-2 text-center shadow-chunky-sm">
      <div className="font-heading text-2xl font-extrabold">{n}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function Section({ title, tools, empty }: { title: string; tools: ToolCardRow[]; empty: string }) {
  return (
    <section className="space-y-4">
      <h2 className="font-heading text-2xl font-bold">{title}</h2>
      {tools.length ? <ToolGrid tools={tools} /> : empty ? <EmptyState emoji="🫙" title={empty} /> : null}
    </section>
  );
}
