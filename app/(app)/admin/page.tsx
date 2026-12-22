import type { Metadata } from "next";
import Link from "next/link";
import { AdminFlagRow, AdminToolRow, MakeAdminForm } from "@/components/admin/admin-rows";
import { UserAvatar } from "@/components/user-avatar";
import { requireAdmin } from "@/lib/auth";
import { timeAgo } from "@/lib/format";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Admin" };

export default async function AdminPage() {
  await requireAdmin();
  const supabase = await createClient();
  const [{ data: flags }, { data: tools }, { data: admins }] = await Promise.all([
    supabase
      .from("flags")
      .select("id, reason, created_at, tool:tools(id, slug, name, is_hidden), reporter:profiles!flags_reporter_id_fkey(name)")
      .is("resolved_at", null)
      .order("created_at", { ascending: false }),
    supabase
      .from("tools")
      .select("id, slug, name, status, is_hidden, hidden_reason, secret_warnings, updated_at, owner:profiles!tools_owner_id_fkey(name, email)")
      .order("updated_at", { ascending: false }),
    supabase.from("profiles").select("id, name, email, avatar_url").eq("is_admin", true).order("name"),
  ]);

  const all = tools ?? [];
  const withSecrets = all.filter((t) => Array.isArray(t.secret_warnings) && t.secret_warnings.length > 0);
  const hidden = all.filter((t) => t.is_hidden);

  return (
    <div className="space-y-10">
      <div>
        <h1 className="font-heading text-4xl font-extrabold tracking-tight">Admin</h1>
        <p className="mt-2 text-muted-foreground">Reports, secret warnings, hidden tools and ownership.</p>
      </div>

      <Link
        href="/admin/users"
        className="card-pop flex items-center justify-between gap-4 p-5"
      >
        <span>
          <span className="block font-heading text-xl font-bold">👥 People</span>
          <span className="text-sm text-muted-foreground">See everyone and what they're doing. Add, edit, deactivate or remove people.</span>
        </span>
        <span className="text-2xl">→</span>
      </Link>

      <Block title={`🚩 Open reports (${flags?.length ?? 0})`}>
        {flags?.length ? (
          <ul className="divide-y divide-border">
            {flags.map((f) => (
              <AdminFlagRow
                key={f.id}
                flagId={f.id}
                reason={f.reason}
                when={timeAgo(f.created_at)}
                reporter={f.reporter?.name ?? "Someone"}
                tool={f.tool}
              />
            ))}
          </ul>
        ) : (
          <Empty>No open reports. 🧘</Empty>
        )}
      </Block>

      <Block title={`🔑 Possible secrets (${withSecrets.length})`}>
        {withSecrets.length ? (
          <ul className="divide-y divide-border">
            {withSecrets.map((t) => (
              <li key={t.id} className="flex flex-wrap items-center gap-2 py-2 text-sm">
                <Link href={`/tools/${t.slug}`} className="font-semibold hover:underline">
                  {t.name}
                </Link>
                <span className="text-muted-foreground">
                  {(t.secret_warnings as { field: string; kind: string }[]).map((w) => `${w.field}: ${w.kind}`).join(", ")}
                </span>
              </li>
            ))}
          </ul>
        ) : (
          <Empty>Nothing flagged by the secret check.</Empty>
        )}
      </Block>

      <Block title={`🙈 Hidden (${hidden.length})`}>
        {hidden.length ? (
          <ul className="divide-y divide-border">
            {hidden.map((t) => (
              <AdminToolRow key={t.id} tool={t} />
            ))}
          </ul>
        ) : (
          <Empty>No hidden tools.</Empty>
        )}
      </Block>

      <Block title={`🧰 All tools (${all.length})`}>
        <ul className="divide-y divide-border">
          {all.map((t) => (
            <AdminToolRow key={t.id} tool={t} />
          ))}
        </ul>
      </Block>

      <Block title="👑 Admins">
        <ul className="mb-4 flex flex-wrap gap-2">
          {(admins ?? []).map((a) => (
            <li key={a.id} className="flex items-center gap-2 rounded-full bg-muted py-1 pr-3 pl-1 text-sm">
              <UserAvatar name={a.name} src={a.avatar_url} className="size-6 border" /> {a.name}
            </li>
          ))}
        </ul>
        <MakeAdminForm />
      </Block>
    </div>
  );
}

function Block({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <section className="space-y-3 rounded-2xl border-2 border-foreground bg-card p-5">
      <h2 className="font-heading text-xl font-bold">{title}</h2>
      {children}
    </section>
  );
}

function Empty({ children }: { children: React.ReactNode }) {
  return <p className="text-sm text-muted-foreground">{children}</p>;
}
