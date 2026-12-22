"use client";

import { useMemo, useState, useTransition } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import { Loader2, Search, UserPlus, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/user-avatar";
import { deleteUser, inviteUser, removeInvite, setAdmin, setUserActive, updateUser } from "@/lib/actions/admin";
import { ALLOWED_EMAIL_DOMAIN, TEAMS } from "@/lib/constants";
import { cn } from "@/lib/utils";

type R = { ok: boolean; error?: string };
function useRun() {
  const router = useRouter();
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<R>, ok?: string, after?: () => void) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) return void toast.error(res.error ?? "Something went wrong");
      if (ok) toast.success(ok);
      after?.();
      router.refresh();
    });
  return { pending, run };
}

export type AdminUserRow = {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  team: string | null;
  role: string | null;
  is_admin: boolean;
  is_active: boolean;
  last_active: string;
  joined: string;
  tools_built: number;
  tools_used: number;
  comments: number;
  wishes: number;
  views_30d: number;
};

/** Searchable, filterable table of everyone. */
export function UserTable({ users }: { users: AdminUserRow[] }) {
  const [q, setQ] = useState("");
  const [filter, setFilter] = useState<"all" | "admins" | "builders" | "inactive">("all");
  const shown = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return users.filter((u) => {
      if (filter === "admins" && !u.is_admin) return false;
      if (filter === "builders" && u.tools_built === 0) return false;
      if (filter === "inactive" && u.is_active) return false;
      if (filter !== "inactive" && filter !== "all" && !u.is_active) return false;
      if (!needle) return true;
      return [u.name, u.email, u.team, u.role].some((v) => v?.toLowerCase().includes(needle));
    });
  }, [users, q, filter]);

  const counts = {
    all: users.length,
    admins: users.filter((u) => u.is_admin && u.is_active).length,
    builders: users.filter((u) => u.tools_built > 0 && u.is_active).length,
    inactive: users.filter((u) => !u.is_active).length,
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-2">
        <div className="relative min-w-56 flex-1">
          <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
          <Input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Search name, email, team…" className="bg-card pl-9" />
        </div>
        {(["all", "admins", "builders", "inactive"] as const).map((f) => (
          <button
            key={f}
            type="button"
            onClick={() => setFilter(f)}
            aria-pressed={filter === f}
            className={cn(
              "rounded-full border-2 px-3 py-1 text-sm font-medium capitalize",
              filter === f ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground",
            )}
          >
            {f === "inactive" ? "Deactivated" : f} ({counts[f]})
          </button>
        ))}
      </div>

      <div className="overflow-x-auto rounded-2xl border-2 border-foreground bg-card">
        <table className="w-full text-sm">
          <thead className="border-b-2 border-foreground bg-muted text-left text-xs tracking-wide text-muted-foreground uppercase">
            <tr>
              <th className="px-4 py-2.5">Person</th>
              <th className="px-3 py-2.5">Team</th>
              <th className="px-3 py-2.5 text-right" title="Tools they build">Builds</th>
              <th className="px-3 py-2.5 text-right" title="Tools they use">Uses</th>
              <th className="px-3 py-2.5 text-right">Comments</th>
              <th className="px-3 py-2.5 text-right">Wishes</th>
              <th className="px-3 py-2.5 text-right" title="Tool page views and opens, last 30 days">Views 30d</th>
              <th className="px-3 py-2.5">Last active</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-border">
            {shown.map((u) => (
              <tr key={u.id} className={cn("hover:bg-muted/60", !u.is_active && "opacity-60")}>
                <td className="px-4 py-2.5">
                  <Link href={`/admin/users/${u.id}`} className="flex items-center gap-2.5">
                    <UserAvatar name={u.name} src={u.avatar_url} className="size-8 border" />
                    <span className="min-w-0">
                      <span className="flex items-center gap-1.5 font-semibold hover:underline">
                        {u.name}
                        {u.is_admin && <span className="rounded-full bg-shed px-1.5 text-[10px] font-bold text-shed-foreground">ADMIN</span>}
                        {!u.is_active && <span className="rounded-full bg-destructive px-1.5 text-[10px] font-bold text-white">OFF</span>}
                      </span>
                      <span className="block truncate text-xs text-muted-foreground">{u.email}</span>
                    </span>
                  </Link>
                </td>
                <td className="px-3 py-2.5 text-muted-foreground">
                  {u.team ?? "—"}
                  {u.role && <span className="block text-xs">{u.role}</span>}
                </td>
                <Num n={u.tools_built} />
                <Num n={u.tools_used} />
                <Num n={u.comments} />
                <Num n={u.wishes} />
                <Num n={u.views_30d} />
                <td className="px-3 py-2.5 whitespace-nowrap text-muted-foreground">{u.last_active}</td>
              </tr>
            ))}
            {!shown.length && (
              <tr>
                <td colSpan={8} className="px-4 py-8 text-center text-muted-foreground">
                  Nobody matches.
                </td>
              </tr>
            )}
          </tbody>
        </table>
      </div>
    </div>
  );
}

function Num({ n }: { n: number }) {
  return <td className={cn("px-3 py-2.5 text-right tabular-nums", n === 0 && "text-muted-foreground/60")}>{n}</td>;
}

/** Pre-add someone before they first sign in (name, team, role, admin). */
export function InviteForm() {
  const { pending, run } = useRun();
  const [open, setOpen] = useState(false);
  const [f, setF] = useState({ email: "", name: "", team: "", role: "", makeAdmin: false });
  const reset = () => setF({ email: "", name: "", team: "", role: "", makeAdmin: false });

  if (!open) {
    return (
      <Button onClick={() => setOpen(true)} className="border-2 border-foreground bg-shed font-semibold text-shed-foreground shadow-chunky-sm hover:bg-shed/80">
        <UserPlus className="size-4" /> Add a person
      </Button>
    );
  }
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault();
        run(() => inviteUser(f), `${f.email} added. They'll get these settings when they first sign in.`, () => {
          reset();
          setOpen(false);
        });
      }}
      className="space-y-3 rounded-2xl border-2 border-foreground bg-card p-4 shadow-chunky-sm"
    >
      <div className="flex items-center justify-between">
        <h3 className="font-heading font-bold">Add a person</h3>
        <button type="button" onClick={() => setOpen(false)} aria-label="Close">
          <X className="size-4" />
        </button>
      </div>
      <div className="grid gap-2 sm:grid-cols-2">
        <Input required type="email" value={f.email} onChange={(e) => setF({ ...f, email: e.target.value })} placeholder={`name@${ALLOWED_EMAIL_DOMAIN}`} />
        <Input value={f.name} onChange={(e) => setF({ ...f, name: e.target.value })} placeholder="Name (optional)" />
        <Input list="teams" value={f.team} onChange={(e) => setF({ ...f, team: e.target.value })} placeholder="Team (optional)" />
        <Input value={f.role} onChange={(e) => setF({ ...f, role: e.target.value })} placeholder="Role (optional)" />
      </div>
      <datalist id="teams">
        {TEAMS.map((t) => (
          <option key={t} value={t} />
        ))}
      </datalist>
      <label className="flex items-center gap-2 text-sm">
        <input type="checkbox" checked={f.makeAdmin} onChange={(e) => setF({ ...f, makeAdmin: e.target.checked })} className="size-4 accent-black" />
        Make them an admin
      </label>
      <p className="text-xs text-muted-foreground">
        Anyone with a @{ALLOWED_EMAIL_DOMAIN} Google account can already sign in. Adding them here sets their name, team and
        access in advance, and shows them as invited until they do.
      </p>
      <Button type="submit" disabled={pending}>
        {pending && <Loader2 className="size-4 animate-spin" />} Add
      </Button>
    </form>
  );
}

export function InviteRow({ email, name, team, makeAdmin, when }: { email: string; name: string | null; team: string | null; makeAdmin: boolean; when: string }) {
  const { pending, run } = useRun();
  return (
    <li className="flex flex-wrap items-center gap-3 py-2 text-sm">
      <span className="min-w-0 flex-1">
        <span className="font-semibold">{name || email}</span>
        {name && <span className="text-muted-foreground"> · {email}</span>}
        {team && <span className="text-muted-foreground"> · {team}</span>}
        {makeAdmin && <span className="ml-1.5 rounded-full bg-shed px-1.5 text-[10px] font-bold text-shed-foreground">ADMIN</span>}
        <span className="block text-xs text-muted-foreground">Added {when}, hasn't signed in yet</span>
      </span>
      <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => removeInvite(email), "Removed")}>
        Remove
      </Button>
    </li>
  );
}

/** Everything an admin can do to one person. */
export function UserActions({
  user,
  isSelf,
  ownsTools,
}: {
  user: { id: string; name: string; email: string; team: string | null; role: string | null; is_admin: boolean; is_active: boolean };
  isSelf: boolean;
  ownsTools: number;
}) {
  const router = useRouter();
  const { pending, run } = useRun();
  const [details, setDetails] = useState({ name: user.name, team: user.team ?? "", role: user.role ?? "" });
  const [reason, setReason] = useState("");
  const [heir, setHeir] = useState("");
  const [confirmDelete, setConfirmDelete] = useState("");
  const dirty = details.name !== user.name || details.team !== (user.team ?? "") || details.role !== (user.role ?? "");

  return (
    <div className="space-y-5">
      <Panel title="Details">
        <div className="grid gap-2 sm:grid-cols-3">
          <Input value={details.name} onChange={(e) => setDetails({ ...details, name: e.target.value })} placeholder="Name" />
          <Input list="teams" value={details.team} onChange={(e) => setDetails({ ...details, team: e.target.value })} placeholder="Team" />
          <Input value={details.role} onChange={(e) => setDetails({ ...details, role: e.target.value })} placeholder="Role" />
        </div>
        <datalist id="teams">
          {TEAMS.map((t) => (
            <option key={t} value={t} />
          ))}
        </datalist>
        <Button size="sm" disabled={!dirty || pending} onClick={() => run(() => updateUser(user.id, details), "Saved")}>
          Save details
        </Button>
      </Panel>

      <Panel title="Admin rights">
        <p className="text-sm text-muted-foreground">
          {user.is_admin ? `${user.name} can hide tools, resolve reports and manage people.` : `${user.name} is a regular member.`}
        </p>
        {isSelf ? (
          <p className="text-xs text-muted-foreground">You can't change your own admin rights.</p>
        ) : (
          <Button
            size="sm"
            variant="outline"
            disabled={pending || !user.is_active}
            onClick={() => run(() => setAdmin(user.id, !user.is_admin), user.is_admin ? "Admin rights removed" : "Now an admin")}
          >
            {user.is_admin ? "Remove admin rights" : "Make admin"}
          </Button>
        )}
      </Panel>

      {!isSelf && (
        <Panel title={user.is_active ? "Deactivate" : "Deactivated"} danger={user.is_active}>
          {user.is_active ? (
            <>
              <p className="text-sm text-muted-foreground">
                Signs them out and blocks access. Their tools stay up for everyone else. You can switch them back on any time.
              </p>
              <Input value={reason} onChange={(e) => setReason(e.target.value)} placeholder="Reason (optional, e.g. left WLDD)" />
              <Button size="sm" variant="destructive" disabled={pending} onClick={() => run(() => setUserActive(user.id, false, reason), `${user.name} deactivated`)}>
                Deactivate {user.name.split(" ")[0]}
              </Button>
            </>
          ) : (
            <>
              <p className="text-sm text-muted-foreground">{user.name} can't sign in or see anything right now.</p>
              <Button size="sm" disabled={pending} onClick={() => run(() => setUserActive(user.id, true), `${user.name} can sign in again`)}>
                Reactivate
              </Button>
            </>
          )}
        </Panel>
      )}

      {!isSelf && (
        <Panel title="Delete for good" danger>
          <p className="text-sm text-muted-foreground">
            Removes their account along with their comments, wishes, upvotes and notifications. This can't be undone; deactivating is
            usually enough.
          </p>
          {ownsTools > 0 && (
            <div className="space-y-1">
              <p className="text-sm font-medium">They own {ownsTools === 1 ? "1 tool" : `${ownsTools} tools`}. Who should take over?</p>
              <Input type="email" value={heir} onChange={(e) => setHeir(e.target.value)} placeholder={`new.owner@${ALLOWED_EMAIL_DOMAIN}`} />
            </div>
          )}
          <Input value={confirmDelete} onChange={(e) => setConfirmDelete(e.target.value)} placeholder={`Type ${user.email} to confirm`} />
          <Button
            size="sm"
            variant="destructive"
            disabled={pending || confirmDelete.trim().toLowerCase() !== user.email || (ownsTools > 0 && !heir.trim())}
            onClick={() =>
              run(() => deleteUser(user.id, heir), `${user.name} deleted`, () => {
                router.push("/admin/users");
              })
            }
          >
            Delete {user.name.split(" ")[0]} permanently
          </Button>
        </Panel>
      )}
    </div>
  );
}

function Panel({ title, danger, children }: { title: string; danger?: boolean; children: React.ReactNode }) {
  return (
    <section className={cn("space-y-3 rounded-2xl border-2 bg-card p-4", danger ? "border-destructive/60" : "border-foreground")}>
      <h3 className="font-heading font-bold">{title}</h3>
      {children}
    </section>
  );
}
