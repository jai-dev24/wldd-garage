import type { Metadata } from "next";
import Link from "next/link";
import { ArrowRight, Plus } from "lucide-react";
import { StatusBadge, ToolTile } from "@/components/badges";
import { InboxList } from "@/components/inbox-list";
import { PickUpButton } from "@/components/pick-up-button";
import { EmptyState } from "@/components/tool-card";
import { UserAvatar } from "@/components/user-avatar";
import { requireUser } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { getInbox } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "My Garage" };

type Person = { id: string; name: string; avatar_url: string | null };

const WISH_STATUS: Record<string, string> = {
  open: "🕯️ Waiting for a builder",
  claimed: "🔨 Being built",
  done: "🎉 Done",
  wontdo: "🙅 Won't do",
};

export default async function MyShedPage() {
  const user = await requireUser();
  const supabase = await createClient();

  const { data: builderRows } = await supabase.from("tool_builders").select("tool_id").eq("profile_id", user.id);
  const toolIds = (builderRows ?? []).map((r) => r.tool_id);

  const wishSelect =
    "id, title, status, created_at, requested_by, requester:profiles!requests_requested_by_fkey(id, name, avatar_url), claimer:profiles!requests_claimed_by_fkey(id, name, avatar_url), tool:tools(slug, name), votes:request_votes(count)";

  const [inbox, tools, users, myWishes, pickedUp, openWishes] = await Promise.all([
    getInbox(user.id, 6),
    toolIds.length
      ? supabase
          .from("tool_cards")
          .select("id, slug, name, tagline, category, status, upvote_count, use_count, comment_count, views_7d")
          .in("id", toolIds)
          .order("last_activity_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    toolIds.length
      ? supabase
          .from("uses")
          .select("tool_id, created_at, user:profiles(id, name, avatar_url)")
          .in("tool_id", toolIds)
          .order("created_at", { ascending: false })
      : Promise.resolve({ data: [] }),
    supabase.from("requests").select(wishSelect).eq("requested_by", user.id).order("created_at", { ascending: false }),
    supabase
      .from("requests")
      .select(wishSelect)
      .eq("claimed_by", user.id)
      .in("status", ["claimed", "done"])
      .order("updated_at", { ascending: false }),
    supabase.from("requests").select(wishSelect).eq("status", "open").neq("requested_by", user.id).limit(50),
  ]);

  const toolList = (tools.data ?? []) as {
    id: string;
    slug: string;
    name: string;
    tagline: string | null;
    category: string;
    status: string;
    upvote_count: number | null;
    use_count: number | null;
    comment_count: number | null;
    views_7d: number | null;
  }[];
  const usersByTool = new Map<string, { user: Person; created_at: string }[]>();
  for (const u of (users.data ?? []) as unknown as { tool_id: string; created_at: string; user: Person | null }[]) {
    if (!u.user) continue;
    usersByTool.set(u.tool_id, [...(usersByTool.get(u.tool_id) ?? []), { user: u.user, created_at: u.created_at }]);
  }
  const totalUsers = new Set([...usersByTool.values()].flat().map((u) => u.user.id)).size;

  type Wish = {
    id: string;
    title: string;
    status: string;
    created_at: string;
    requester: Person | null;
    claimer: Person | null;
    tool: { slug: string; name: string } | null;
    votes: { count: number }[];
  };
  const votes = (w: Wish) => w.votes?.[0]?.count ?? 0;
  const mine = (myWishes.data ?? []) as unknown as Wish[];
  const picked = (pickedUp.data ?? []) as unknown as Wish[];
  const open = ((openWishes.data ?? []) as unknown as Wish[]).sort((a, b) => votes(b) - votes(a)).slice(0, 6);
  const unread = inbox.filter((n) => !n.read_at).length;
  const firstName = user.name.split(" ")[0];

  return (
    <div className="space-y-12">
      {/* Header */}
      <header className="flex flex-col gap-6 sm:flex-row sm:items-end sm:justify-between">
        <div className="flex items-center gap-4">
          <UserAvatar name={user.name} src={user.avatar_url} className="size-16 border-2 border-foreground shadow-chunky-sm" />
          <div>
            <h1 className="font-heading text-4xl font-extrabold tracking-tight">Hey {firstName} 👋</h1>
            <p className="text-muted-foreground">Your corner of the Garage: what you build, who uses it, and what you wished for.</p>
          </div>
        </div>
        <div className="grid grid-cols-3 gap-2 text-center">
          <Stat n={toolList.length} label={toolList.length === 1 ? "tool" : "tools"} />
          <Stat n={totalUsers} label={totalUsers === 1 ? "person uses them" : "people use them"} />
          <Stat n={mine.length} label={mine.length === 1 ? "wish" : "wishes"} />
        </div>
      </header>

      {/* Inbox */}
      <section className="space-y-3">
        <SectionHead
          title={`🔔 What's new${unread ? ` (${unread})` : ""}`}
          hint="Feedback on your tools and news on your wishes."
          href="/inbox"
          linkText="Open inbox"
        />
        {inbox.length ? (
          <InboxList items={inbox} />
        ) : (
          <EmptyState emoji="📭" title="All quiet">
            When people comment on or start using your tools, it shows up here.
          </EmptyState>
        )}
      </section>

      {/* My tools */}
      <section className="space-y-3">
        <SectionHead title="🛠️ Your tools" hint="Everything you build or help build, and who's using it." href="/submit" linkText="Submit a tool" plus />
        {toolList.length ? (
          <div className="grid gap-4 md:grid-cols-2">
            {toolList.map((t) => {
              const people = usersByTool.get(t.id) ?? [];
              return (
                <div key={t.id} className="card-pop space-y-4 p-5 hover:translate-0">
                  <div className="flex items-start gap-3">
                    <ToolTile name={t.name} category={t.category} className="size-12 text-2xl" />
                    <div className="min-w-0 flex-1">
                      <Link href={`/tools/${t.slug}`} className="font-heading text-lg font-bold hover:underline">
                        {t.name}
                      </Link>
                      {t.tagline && <p className="line-clamp-1 text-sm text-muted-foreground">{t.tagline}</p>}
                    </div>
                    <StatusBadge status={t.status} />
                  </div>
                  <div className="flex flex-wrap gap-x-4 gap-y-1 text-sm">
                    <span>⬆️ {t.upvote_count ?? 0} upvotes</span>
                    <span>💬 {t.comment_count ?? 0} comments</span>
                    <span>👀 {t.views_7d ?? 0} views this week</span>
                  </div>
                  <div>
                    <div className="mb-1.5 text-xs font-bold tracking-widest text-muted-foreground uppercase">
                      Used by {people.length}
                    </div>
                    {people.length ? (
                      <div className="flex flex-wrap gap-1.5">
                        {people.slice(0, 12).map(({ user: p, created_at }) => (
                          <Link
                            key={p.id}
                            href={`/people/${p.id}`}
                            title={`${p.name} · since ${timeAgo(created_at)}`}
                            className="flex items-center gap-1.5 rounded-full bg-muted py-0.5 pr-2.5 pl-0.5 text-xs hover:bg-shed"
                          >
                            <UserAvatar name={p.name} src={p.avatar_url} className="size-5 border" />
                            {p.name.split(" ")[0]}
                          </Link>
                        ))}
                        {people.length > 12 && <span className="self-center text-xs text-muted-foreground">+{people.length - 12} more</span>}
                      </div>
                    ) : (
                      <p className="text-sm text-muted-foreground">Nobody yet. Share the link in Slack, or add a setup guide so people can get going.</p>
                    )}
                  </div>
                  <div className="flex gap-3 text-sm">
                    <Link href={`/tools/${t.slug}#comments`} className="font-medium underline">
                      Read feedback
                    </Link>
                    <Link href={`/tools/${t.slug}/edit`} className="font-medium underline">
                      Edit
                    </Link>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <EmptyState emoji="🧰" title="You haven't parked anything in the garage yet">
            Built a script, a sheet, a prompt or an app? <Link href="/submit" className="underline">Submit it</Link>. It takes two
            minutes.
          </EmptyState>
        )}
      </section>

      {/* Wishes */}
      <div className="grid gap-10 lg:grid-cols-2">
        <section className="space-y-3">
          <SectionHead title="🌠 Your wishes" hint="Tools you asked for." href="/requests" linkText="Make a wish" plus />
          {mine.length ? (
            <ul className="space-y-2">
              {mine.map((w) => (
                <WishRow key={w.id} w={w} votes={votes(w)}>
                  <span>{WISH_STATUS[w.status]}</span>
                  {w.claimer && (
                    <span className="flex items-center gap-1">
                      by <UserAvatar name={w.claimer.name} src={w.claimer.avatar_url} className="size-4 border" /> {w.claimer.name}
                    </span>
                  )}
                  {w.tool && (
                    <Link href={`/tools/${w.tool.slug}`} className="font-semibold underline">
                      → {w.tool.name}
                    </Link>
                  )}
                </WishRow>
              ))}
            </ul>
          ) : (
            <EmptyState emoji="🌠" title="No wishes yet">
              Wish we had a tool for something? <Link href="/requests" className="underline">Post it</Link> and a builder can pick it up.
            </EmptyState>
          )}
        </section>

        <section className="space-y-3">
          <SectionHead title="🙋 Wishes you picked up" hint="What you promised to build." href="/requests" linkText="Wishlist" />
          {picked.length ? (
            <ul className="space-y-2">
              {picked.map((w) => (
                <WishRow key={w.id} w={w} votes={votes(w)}>
                  <span>{WISH_STATUS[w.status]}</span>
                  {w.requester && <span>for {w.requester.name}</span>}
                  {w.status === "claimed" && (
                    <Link href="/requests" className="font-semibold underline">
                      Mark done
                    </Link>
                  )}
                </WishRow>
              ))}
            </ul>
          ) : (
            <EmptyState emoji="🪄" title="Nothing picked up yet">
              Pick one from the list below.
            </EmptyState>
          )}
        </section>
      </div>

      {/* Open wishes to pick up */}
      <section className="space-y-3">
        <SectionHead
          title="✨ Wishes waiting for a builder"
          hint="Most wanted first. Pick one up and the person who asked gets told."
          href="/requests"
          linkText="See all"
        />
        {open.length ? (
          <ul className="grid gap-3 md:grid-cols-2">
            {open.map((w) => (
              <li key={w.id} className="flex items-center gap-3 rounded-2xl border-2 border-border bg-card p-4">
                <div className="flex size-12 shrink-0 flex-col items-center justify-center rounded-xl bg-muted text-sm font-bold">
                  ⬆️ {votes(w)}
                </div>
                <div className="min-w-0 flex-1">
                  <p className="font-semibold">{w.title}</p>
                  <p className="text-xs text-muted-foreground">
                    {w.requester?.name ?? "Someone"} · {timeAgo(w.created_at)}
                  </p>
                </div>
                <PickUpButton requestId={w.id} />
              </li>
            ))}
          </ul>
        ) : (
          <EmptyState emoji="🎈" title="No open wishes right now">
            Everything anyone asked for is being built. Nice.
          </EmptyState>
        )}
      </section>
    </div>
  );
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-xl border-2 border-foreground bg-card px-4 py-2 shadow-chunky-sm">
      <div className="font-heading text-2xl font-extrabold">{n}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function SectionHead({
  title,
  hint,
  href,
  linkText,
  plus,
}: {
  title: string;
  hint: string;
  href: string;
  linkText: string;
  plus?: boolean;
}) {
  return (
    <div className="flex flex-wrap items-end justify-between gap-2">
      <div>
        <h2 className="font-heading text-2xl font-bold">{title}</h2>
        <p className="text-sm text-muted-foreground">{hint}</p>
      </div>
      <Link href={href} className="inline-flex items-center gap-1 text-sm font-semibold hover:underline">
        {plus ? <Plus className="size-4" /> : null}
        {linkText}
        {plus ? null : <ArrowRight className="size-4" />}
      </Link>
    </div>
  );
}

function WishRow({
  w,
  votes,
  children,
}: {
  w: { id: string; title: string; created_at: string };
  votes: number;
  children: React.ReactNode;
}) {
  return (
    <li className="rounded-xl border-2 border-border bg-card p-3">
      <div className="flex items-start justify-between gap-3">
        <p className="font-semibold">{w.title}</p>
        <span className="shrink-0 text-xs text-muted-foreground">⬆️ {votes}</span>
      </div>
      <div className="mt-1 flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">{children}</div>
    </li>
  );
}
