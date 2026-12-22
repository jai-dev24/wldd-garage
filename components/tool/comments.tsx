"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Textarea } from "@/components/ui/textarea";
import { UserAvatar } from "@/components/user-avatar";
import { addComment, deleteComment } from "@/lib/actions/engagement";
import { timeAgo } from "@/lib/format";

export type CommentRow = {
  id: string;
  body: string;
  created_at: string;
  deleted_at: string | null;
  parent_id: string | null;
  author: { id: string; name: string; avatar_url: string | null } | null;
};

export function Comments({
  toolId,
  comments,
  viewerId,
  viewerIsAdmin,
}: {
  toolId: string;
  comments: CommentRow[];
  viewerId: string;
  viewerIsAdmin: boolean;
}) {
  const roots = comments.filter((c) => !c.parent_id);
  const replies = (id: string) => comments.filter((c) => c.parent_id === id);

  return (
    <section id="comments" className="scroll-mt-24 space-y-4">
      <h2 className="font-heading text-2xl font-bold">
        Chatter <span className="text-base font-normal text-muted-foreground">({comments.filter((c) => !c.deleted_at).length})</span>
      </h2>
      <CommentForm toolId={toolId} placeholder="Ask a question, report a bug, say thanks…" />
      <ul className="space-y-4">
        {roots.map((c) => (
          <li key={c.id}>
            <CommentItem c={c} toolId={toolId} viewerId={viewerId} viewerIsAdmin={viewerIsAdmin} canReply />
            {replies(c.id).length > 0 && (
              <ul className="mt-3 ml-10 space-y-3 border-l-2 border-border pl-4">
                {replies(c.id).map((r) => (
                  <li key={r.id}>
                    <CommentItem c={r} toolId={toolId} viewerId={viewerId} viewerIsAdmin={viewerIsAdmin} />
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ul>
      {roots.length === 0 && <p className="text-sm text-muted-foreground">No chatter yet. Break the silence.</p>}
    </section>
  );
}

function CommentItem({
  c,
  toolId,
  viewerId,
  viewerIsAdmin,
  canReply,
}: {
  c: CommentRow;
  toolId: string;
  viewerId: string;
  viewerIsAdmin: boolean;
  canReply?: boolean;
}) {
  const [replying, setReplying] = useState(false);
  const [pending, start] = useTransition();
  const mine = c.author?.id === viewerId;

  if (c.deleted_at) {
    return <p className="text-sm text-muted-foreground italic">Comment removed.</p>;
  }
  return (
    <div className="flex gap-3">
      <UserAvatar name={c.author?.name} src={c.author?.avatar_url} className="size-8" />
      <div className="min-w-0 flex-1">
        <div className="flex items-baseline gap-2 text-sm">
          {c.author ? (
            <Link href={`/people/${c.author.id}`} className="font-semibold hover:underline">
              {c.author.name}
            </Link>
          ) : (
            <span className="font-semibold">Someone</span>
          )}
          <span className="text-xs text-muted-foreground">{timeAgo(c.created_at)}</span>
        </div>
        <p className="mt-0.5 text-sm whitespace-pre-wrap">{c.body}</p>
        <div className="mt-1 flex gap-3 text-xs text-muted-foreground">
          {canReply && (
            <button type="button" className="hover:text-foreground" onClick={() => setReplying((r) => !r)}>
              Reply
            </button>
          )}
          {(mine || viewerIsAdmin) && (
            <button
              type="button"
              disabled={pending}
              className="hover:text-destructive"
              onClick={() =>
                start(async () => {
                  const res = await deleteComment(c.id, toolId);
                  if (!res.ok) toast.error(res.error);
                })
              }
            >
              Delete
            </button>
          )}
        </div>
        {replying && (
          <div className="mt-2">
            <CommentForm toolId={toolId} parentId={c.id} placeholder="Reply…" onDone={() => setReplying(false)} compact />
          </div>
        )}
      </div>
    </div>
  );
}

function CommentForm({
  toolId,
  parentId,
  placeholder,
  onDone,
  compact,
}: {
  toolId: string;
  parentId?: string;
  placeholder: string;
  onDone?: () => void;
  compact?: boolean;
}) {
  const [body, setBody] = useState("");
  const [pending, start] = useTransition();
  return (
    <form
      className="space-y-2"
      onSubmit={(e) => {
        e.preventDefault();
        if (!body.trim()) return;
        start(async () => {
          const res = await addComment({ tool_id: toolId, body, parent_id: parentId ?? null });
          if (!res.ok) return void toast.error(res.error);
          setBody("");
          onDone?.();
        });
      }}
    >
      <Textarea
        value={body}
        onChange={(e) => setBody(e.target.value)}
        placeholder={placeholder}
        rows={compact ? 2 : 3}
        maxLength={5000}
        className="bg-card"
      />
      <div className="flex justify-end">
        <Button type="submit" disabled={pending || !body.trim()} size={compact ? "sm" : "default"}>
          {pending ? "Posting…" : parentId ? "Reply" : "Post"}
        </Button>
      </div>
    </form>
  );
}
