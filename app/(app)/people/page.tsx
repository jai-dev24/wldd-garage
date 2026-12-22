import type { Metadata } from "next";
import Link from "next/link";
import { UserAvatar } from "@/components/user-avatar";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Builders" };

export default async function PeoplePage() {
  const supabase = await createClient();
  const [{ data: profiles }, { data: builds }] = await Promise.all([
    supabase.from("profiles").select("id, name, avatar_url, team, role").order("name"),
    supabase.from("tool_builders").select("profile_id, tool:tools(status, is_hidden)"),
  ]);

  const counts = new Map<string, { live: number; wip: number }>();
  for (const b of builds ?? []) {
    if (!b.tool || b.tool.is_hidden) continue;
    const c = counts.get(b.profile_id) ?? { live: 0, wip: 0 };
    if (b.tool.status === "live") c.live++;
    else if (b.tool.status === "building" || b.tool.status === "idea") c.wip++;
    counts.set(b.profile_id, c);
  }
  const people = (profiles ?? [])
    .map((p) => ({ ...p, ...(counts.get(p.id) ?? { live: 0, wip: 0 }) }))
    .sort((a, b) => b.live * 2 + b.wip - (a.live * 2 + a.wip) || a.name.localeCompare(b.name));

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-4xl font-extrabold tracking-tight">
          The <span className="highlight">builders</span>
        </h1>
        <p className="mt-2 text-muted-foreground">Everyone who's signed in, ranked by what they've shipped.</p>
      </div>
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {people.map((p) => (
          <Link key={p.id} href={`/people/${p.id}`} className="card-pop flex items-center gap-3 p-4">
            <UserAvatar name={p.name} src={p.avatar_url} className="size-12" />
            <div className="min-w-0 flex-1">
              <div className="truncate font-heading font-bold">{p.name}</div>
              <div className="truncate text-xs text-muted-foreground">{[p.role, p.team].filter(Boolean).join(" · ") || "WLDD"}</div>
            </div>
            <div className="text-right text-xs">
              {p.live > 0 && <div className="font-semibold">🟢 {p.live} live</div>}
              {p.wip > 0 && <div className="text-muted-foreground">🔨 {p.wip} in progress</div>}
            </div>
          </Link>
        ))}
      </div>
    </div>
  );
}
