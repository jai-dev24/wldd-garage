"use client";

import { useOptimistic, useState, useTransition } from "react";
import Link from "next/link";
import { ArrowBigUp, Hammer, Trash2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-avatar";
import {
  claimRequest,
  completeRequest,
  createRequest,
  deleteRequest,
  setRequestStatus,
  toggleRequestVote,
} from "@/lib/actions/requests";
import { timeAgo } from "@/lib/format";
import { cn } from "@/lib/utils";

type Person = { id: string; name: string; avatar_url: string | null } | null;
export type RequestRow = {
  id: string;
  title: string;
  description: string;
  status: "open" | "claimed" | "done" | "wontdo";
  created_at: string;
  claimed_at: string | null;
  requested_by: string;
  claimed_by: string | null;
  requester: Person;
  claimer: Person;
  tool: { slug: string; name: string } | null;
  votes: number;
  voted: boolean;
};

const COLUMNS: { key: RequestRow["status"][]; title: string; empty: string }[] = [
  { key: ["open"], title: "🙏 Wanted", empty: "No open wishes. Suspiciously content." },
  { key: ["claimed"], title: "🔨 Someone's on it", empty: "Nothing claimed yet." },
  { key: ["done"], title: "✅ Granted", empty: "Nothing granted yet." },
];

export function RequestBoard({
  rows,
  viewerId,
  viewerIsAdmin,
  draft,
}: {
  rows: RequestRow[];
  viewerId: string;
  viewerIsAdmin: boolean;
  draft: string;
}) {
  return (
    <div className="space-y-8">
      <NewRequest draft={draft} />
      <div className="grid gap-6 lg:grid-cols-3">
        {COLUMNS.map((col) => {
          const items = rows
            .filter((r) => col.key.includes(r.status))
            .sort((a, b) => b.votes - a.votes || +new Date(b.created_at) - +new Date(a.created_at));
          return (
            <section key={col.title} className="space-y-3">
              <h2 className="font-heading text-xl font-bold">
                {col.title} <span className="text-sm font-normal text-muted-foreground">{items.length}</span>
              </h2>
              {items.length ? (
                items.map((r) => <RequestCard key={r.id} r={r} viewerId={viewerId} viewerIsAdmin={viewerIsAdmin} />)
              ) : (
                <p className="rounded-xl border-2 border-dashed border-border p-4 text-sm text-muted-foreground">{col.empty}</p>
              )}
            </section>
          );
        })}
      </div>
    </div>
  );
}

function NewRequest({ draft }: { draft: string }) {
  const [open, setOpen] = useState(Boolean(draft));
  const [title, setTitle] = useState(draft ? `A tool for ${draft}` : "");
  const [description, setDescription] = useState("");
  const [pending, start] = useTransition();

  if (!open) {
    return (
      <button
        type="button"
        onClick={() => setOpen(true)}
        className="w-full rounded-2xl border-2 border-dashed border-foreground/40 bg-card p-5 text-left text-muted-foreground hover:border-foreground hover:text-foreground"
      >
        ✨ I wish we had a tool for…
      </button>
    );
  }
  return (
    <form
      className="card-pop space-y-3 p-5 hover:translate-0"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await createRequest({ title, description });
          if (!res.ok) return void toast.error(res.error);
          toast.success("Wish posted 🪄");
          setTitle("");
          setDescription("");
          setOpen(false);
        });
      }}
    >
      <Input value={title} onChange={(e) => setTitle(e.target.value)} placeholder="I wish we had a tool for…" maxLength={140} required autoFocus className="h-11 bg-background text-base font-medium" />
      <Textarea value={description} onChange={(e) => setDescription(e.target.value)} placeholder="What's painful today? Who would use it? How often?" rows={3} maxLength={5000} className="bg-background" />
      <div className="flex justify-end gap-2">
        <Button type="button" variant="ghost" onClick={() => setOpen(false)}>
          Cancel
        </Button>
        <Button type="submit" disabled={pending || title.trim().length < 3} className="border-2 border-foreground bg-shed font-semibold text-shed-foreground hover:bg-shed/80">
          Post wish
        </Button>
      </div>
    </form>
  );
}

function RequestCard({ r, viewerId, viewerIsAdmin }: { r: RequestRow; viewerId: string; viewerIsAdmin: boolean }) {
  const [pending, start] = useTransition();
  const [doneOpen, setDoneOpen] = useState(false);
  const [slug, setSlug] = useState("");
  const [vote, setVote] = useOptimistic({ on: r.voted, n: r.votes }, (s, on: boolean) => ({ on, n: s.n + (on ? 1 : -1) }));

  const mineRequest = r.requested_by === viewerId;
  const mineClaim = r.claimed_by === viewerId;
  const run = (fn: () => Promise<{ ok: boolean; error?: string }>, ok?: string) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) toast.error(res.error);
      else if (ok) toast.success(ok);
    });

  return (
    <article id={r.id} className="space-y-3 rounded-2xl border-2 border-foreground bg-card p-4 shadow-chunky-sm">
      <div className="flex gap-3">
        <button
          type="button"
          aria-pressed={vote.on}
          aria-label="Upvote this wish"
          onClick={() =>
            start(async () => {
              setVote(!vote.on);
              const res = await toggleRequestVote(r.id, !vote.on);
              if (!res.ok) toast.error(res.error);
            })
          }
          className={cn(
            "flex h-12 w-11 shrink-0 flex-col items-center justify-center rounded-lg border-2 border-foreground text-xs font-bold",
            vote.on ? "bg-shed text-shed-foreground" : "bg-background hover:bg-muted",
          )}
        >
          <ArrowBigUp className={cn("size-5", vote.on && "fill-current")} />
          {vote.n}
        </button>
        <div className="min-w-0 flex-1">
          <h3 className="font-heading leading-snug font-bold">{r.title}</h3>
          {r.description && <p className="mt-1 line-clamp-4 text-sm whitespace-pre-wrap text-muted-foreground">{r.description}</p>}
        </div>
      </div>

      <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-muted-foreground">
        {r.requester && (
          <Link href={`/people/${r.requester.id}`} className="flex items-center gap-1 hover:underline">
            <UserAvatar name={r.requester.name} src={r.requester.avatar_url} className="size-5 border" />
            {r.requester.name}
          </Link>
        )}
        <span>{timeAgo(r.created_at)}</span>
        {r.claimer && r.status !== "open" && (
          <span className="flex items-center gap-1">
            <Hammer className="size-3" />
            <Link href={`/people/${r.claimer.id}`} className="font-medium text-foreground hover:underline">
              {r.claimer.name}
            </Link>
          </span>
        )}
      </div>

      {r.status === "done" && r.tool && (
        <Link href={`/tools/${r.tool.slug}`} className="inline-flex items-center gap-1 rounded-lg bg-shed px-2 py-1 text-sm font-semibold text-shed-foreground">
          → {r.tool.name}
        </Link>
      )}

      <div className="flex flex-wrap gap-2">
        {r.status === "open" && (
          <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => claimRequest(r.id, true), "It's yours. Go build it 🔨")}>
            I'll build this
          </Button>
        )}
        {r.status === "claimed" && (mineClaim || viewerIsAdmin) && (
          <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => claimRequest(r.id, false))}>
            Unclaim
          </Button>
        )}
        {(r.status === "claimed" || r.status === "open") && (mineClaim || mineRequest || viewerIsAdmin) && (
          <Button size="sm" disabled={pending} onClick={() => setDoneOpen(true)}>
            Mark done
          </Button>
        )}
        {(mineRequest || viewerIsAdmin) && r.status === "open" && (
          <Button size="sm" variant="ghost" disabled={pending} onClick={() => run(() => setRequestStatus(r.id, "wontdo"))}>
            Won't do
          </Button>
        )}
        {(mineRequest || viewerIsAdmin) && (
          <Button size="icon-sm" variant="ghost" aria-label="Delete wish" disabled={pending} onClick={() => run(() => deleteRequest(r.id))}>
            <Trash2 className="size-3.5" />
          </Button>
        )}
      </div>

      <Dialog open={doneOpen} onOpenChange={setDoneOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>Wish granted?</DialogTitle>
            <DialogDescription>Link the tool that solves it. Paste its Garage link or slug, or leave it empty.</DialogDescription>
          </DialogHeader>
          <Input value={slug} onChange={(e) => setSlug(e.target.value)} placeholder="caption-roaster or https://…/tools/caption-roaster" />
          <DialogFooter>
            <Button
              disabled={pending}
              onClick={() =>
                start(async () => {
                  const res = await completeRequest(r.id, slug);
                  if (!res.ok) return void toast.error(res.error);
                  toast.success("Marked done 🎉");
                  setDoneOpen(false);
                })
              }
            >
              Mark done
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </article>
  );
}
