import type { Metadata } from "next";
import Link from "next/link";
import { InviteForm, InviteRow, UserTable, type AdminUserRow } from "@/components/admin/user-admin";
import { requireAdmin } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "People · Admin" };

export default async function AdminUsersPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: users, error }, { data: invites }] = await Promise.all([
    supabase.rpc("admin_list_users"),
    supabase.from("user_invites").select("email, name, team, make_admin, created_at").is("accepted_at", null).order("created_at", { ascending: false }),
  ]);
  if (error) throw new Error(error.message);

  const rows: AdminUserRow[] = (users ?? []).map((u) => ({
    id: u.id,
    email: u.email,
    name: u.name,
    avatar_url: u.avatar_url,
    team: u.team,
    role: u.role,
    is_admin: u.is_admin,
    is_active: u.is_active,
    last_active: u.last_active_at ? timeAgo(u.last_active_at) : "never",
    joined: timeAgo(u.joined_at),
    tools_built: Number(u.tools_built),
    tools_used: Number(u.tools_used),
    comments: Number(u.comments),
    wishes: Number(u.wishes),
    views_30d: Number(u.views_30d),
  }));
  const active = rows.filter((r) => r.is_active);
  const activeThisWeek = countActiveSince(users ?? [], 7);

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4">
        <div>
          <Link href="/admin" className="text-sm text-muted-foreground hover:underline">
            ← Admin
          </Link>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight">People</h1>
          <p className="mt-2 text-muted-foreground">Everyone who has signed in, what they're doing, and their access.</p>
        </div>
        <InviteForm />
      </div>

      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <Stat n={active.length} label="active accounts" />
        <Stat n={activeThisWeek} label="active this week" />
        <Stat n={active.filter((r) => r.tools_built > 0).length} label="builders" />
        <Stat n={rows.length - active.length} label="deactivated" />
      </div>

      {!!invites?.length && (
        <section className="space-y-2 rounded-2xl border-2 border-dashed border-foreground/40 bg-card p-4">
          <h2 className="font-heading font-bold">✉️ Added, waiting to sign in ({invites.length})</h2>
          <ul className="divide-y divide-border">
            {invites.map((i) => (
              <InviteRow key={i.email} email={i.email} name={i.name} team={i.team} makeAdmin={i.make_admin} when={timeAgo(i.created_at)} />
            ))}
          </ul>
        </section>
      )}

      <UserTable users={rows} />
    </div>
  );
}

function countActiveSince(users: { is_active: boolean; last_active_at: string | null }[], days: number) {
  const since = Date.now() - days * 864e5;
  return users.filter((u) => u.is_active && u.last_active_at && new Date(u.last_active_at).getTime() > since).length;
}

function Stat({ n, label }: { n: number; label: string }) {
  return (
    <div className="rounded-2xl border-2 border-foreground bg-card p-3 text-center shadow-chunky-sm">
      <div className="font-heading text-2xl font-extrabold">{n}</div>
      <div className="text-xs text-muted-foreground">{label}</div>
    </div>
  );
}
