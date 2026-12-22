import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { UserActions } from "@/components/admin/user-admin";
import { StatusBadge } from "@/components/badges";
import { UserAvatar } from "@/components/user-avatar";
import { requireAdmin } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Person · Admin" };

const EVENT_LABEL: Record<string, string> = { view: "Viewed", open: "Opened", run: "Ran" };

export default async function AdminUserPage({ params }: { params: Promise<{ id: string }> }) {
  const me = await requireAdmin();
  const { id } = await params;
  const supabase = await createClient();

  const { data: all } = await supabase.rpc("admin_list_users");
  const u = all?.find((x) => x.id === id);
  if (!u) notFound();

  const [{ data: built }, { data: uses }, { data: comments }, { data: wishes }, { data: events }] = await Promise.all([
    supabase
      .from("tool_builders")
      .select("tool:tools(id, slug, name, status, owner_id, is_hidden)")
      .eq("profile_id", id),
    supabase.from("uses").select("created_at, tool:tools(slug, name)").eq("user_id", id).order("created_at", { ascending: false }).limit(20),
    supabase
      .from("comments")
      .select("id, body, created_at, tool:tools(slug, name)")
      .eq("author_id", id)
      .is("deleted_at", null)
      .order("created_at", { ascending: false })
      .limit(10),
    supabase.from("requests").select("id, title, status, created_at").eq("requested_by", id).order("created_at", { ascending: false }).limit(10),
    supabase.from("events").select("id, type, created_at, tool:tools(slug, name)").eq("user_id", id).order("created_at", { ascending: false }).limit(15),
  ]);

  const tools = (built ?? []).map((b) => b.tool).filter((t): t is NonNullable<typeof t> => !!t);
  const owned = tools.filter((t) => t.owner_id === id).length;

  return (
    <div className="space-y-8">
      <div>
        <Link href="/admin/users" className="text-sm text-muted-foreground hover:underline">
          ← People
        </Link>
        <div className="mt-2 flex flex-wrap items-center gap-4">
          <UserAvatar name={u.name} src={u.avatar_url} className="size-16 border-2 border-foreground" />
          <div className="min-w-0">
            <h1 className="flex flex-wrap items-center gap-2 font-heading text-3xl font-extrabold tracking-tight">
              {u.name}
              {u.is_admin && <span className="rounded-full bg-shed px-2 text-xs font-bold text-shed-foreground">ADMIN</span>}
              {!u.is_active && <span className="rounded-full bg-destructive px-2 text-xs font-bold text-white">DEACTIVATED</span>}
            </h1>
            <p className="text-muted-foreground">
              {u.email}
              {u.team && ` · ${u.team}`}
              {u.role && ` · ${u.role}`}
            </p>
            <p className="text-sm text-muted-foreground">
              Joined {timeAgo(u.joined_at)} · last signed in {u.last_sign_in_at ? timeAgo(u.last_sign_in_at) : "never"} ·{" "}
              <Link href={`/people/${u.id}`} className="underline">
                public profile
              </Link>
            </p>
            {!u.is_active && u.deactivated_reason && <p className="mt-1 text-sm">Reason: {u.deactivated_reason}</p>}
          </div>
        </div>
      </div>

      <div className="grid grid-cols-3 gap-3 sm:grid-cols-6">
        <Stat n={u.tools_built} label="builds" />
        <Stat n={u.tools_used} label="uses" />
        <Stat n={u.comments} label="comments" />
        <Stat n={u.wishes} label="wishes" />
        <Stat n={u.upvotes} label="upvotes" />
        <Stat n={u.views_30d} label="views 30d" />
      </div>

      <div className="grid gap-6 lg:grid-cols-[1fr_380px]">
        <div className="space-y-6">
          <Section title="🛠️ Builds">
            {tools.length ? (
              <ul className="divide-y divide-border">
                {tools.map((t) => (
                  <li key={t.id} className="flex items-center gap-2 py-2 text-sm">
                    <Link href={`/tools/${t.slug}`} className="font-semibold hover:underline">
                      {t.name}
                    </Link>
                    <StatusBadge status={t.status} />
                    {t.owner_id === id && <span className="text-xs text-muted-foreground">owner</span>}
                    {t.is_hidden && <span className="text-xs text-muted-foreground">hidden</span>}
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>Hasn't built anything yet.</Empty>
            )}
          </Section>

          <Section title="🧰 Uses">
            {uses?.length ? (
              <div className="flex flex-wrap gap-2">
                {uses.map((x) =>
                  x.tool ? (
                    <Link key={x.tool.slug} href={`/tools/${x.tool.slug}`} className="rounded-full bg-muted px-3 py-1 text-sm hover:underline">
                      {x.tool.name}
                    </Link>
                  ) : null,
                )}
              </div>
            ) : (
              <Empty>Hasn't marked any tools as used.</Empty>
            )}
          </Section>

          <Section title="💬 Recent comments">
            {comments?.length ? (
              <ul className="divide-y divide-border">
                {comments.map((c) => (
                  <li key={c.id} className="py-2 text-sm">
                    <span className="text-muted-foreground">
                      on{" "}
                      {c.tool ? (
                        <Link href={`/tools/${c.tool.slug}#comments`} className="font-medium text-foreground hover:underline">
                          {c.tool.name}
                        </Link>
                      ) : (
                        "a removed tool"
                      )}{" "}
                      · {timeAgo(c.created_at)}
                    </span>
                    <p className="line-clamp-2">{c.body}</p>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No comments.</Empty>
            )}
          </Section>

          <Section title="🌠 Wishes">
            {wishes?.length ? (
              <ul className="divide-y divide-border">
                {wishes.map((w) => (
                  <li key={w.id} className="flex items-center justify-between gap-2 py-2 text-sm">
                    <span className="font-medium">{w.title}</span>
                    <span className="text-xs text-muted-foreground capitalize">{w.status}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No wishes.</Empty>
            )}
          </Section>

          <Section title="👀 Recent activity">
            {events?.length ? (
              <ul className="divide-y divide-border">
                {events.map((e) => (
                  <li key={e.id} className="flex items-center justify-between gap-2 py-1.5 text-sm">
                    <span>
                      {EVENT_LABEL[e.type] ?? e.type}{" "}
                      {e.tool ? (
                        <Link href={`/tools/${e.tool.slug}`} className="font-medium hover:underline">
                          {e.tool.name}
                        </Link>
                      ) : (
                        "a removed tool"
                      )}
                    </span>
                    <span className="text-xs text-muted-foreground">{timeAgo(e.created_at)}</span>
                  </li>
                ))}
              </ul>
            ) : (
              <Empty>No tool views yet.</Empty>
            )}
          </Section>
        </div>

        <UserActions
          user={{ id: u.id, name: u.name, email: u.email, team: u.team, role: u.role, is_admin: u.is_admin, is_active: u.is_active }}
          isSelf={u.id === me.id}
          ownsTools={owned}
        />
      </div>
    </div>
  );
}

function Stat({ n, label }: { n: number | bigint; label: string }) {
  return (
    <div className="rounded-2xl border-2 border-foreground bg-card p-3 text-center">
      <div className="font-heading text-xl font-extrabold">{Number(n)}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}

function Section({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-2xl border-2 border-foreground bg-card p-4">
      <h2 className="font-heading font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}
