"use client";

import { useState, useTransition } from "react";
import Link from "next/link";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { resolveFlag, setHidden, transferOwnership, setAdminByEmail } from "@/lib/actions/admin";

type R = { ok: boolean; error?: string };
function useRun() {
  const [pending, start] = useTransition();
  const run = (fn: () => Promise<R>, ok?: string, after?: () => void) =>
    start(async () => {
      const res = await fn();
      if (!res.ok) return void toast.error(res.error);
      if (ok) toast.success(ok);
      after?.();
    });
  return { pending, run };
}

export function AdminFlagRow({
  flagId,
  reason,
  when,
  reporter,
  tool,
}: {
  flagId: string;
  reason: string;
  when: string;
  reporter: string;
  tool: { id: string; slug: string; name: string; is_hidden: boolean } | null;
}) {
  const { pending, run } = useRun();
  return (
    <li className="flex flex-wrap items-start gap-3 py-3 text-sm">
      <div className="min-w-0 flex-1">
        {tool ? (
          <Link href={`/tools/${tool.slug}`} className="font-semibold hover:underline">
            {tool.name}
          </Link>
        ) : (
          <span className="font-semibold">Deleted tool</span>
        )}
        <p className="mt-0.5">“{reason}”</p>
        <p className="text-xs text-muted-foreground">
          {reporter} · {when}
        </p>
      </div>
      {tool && !tool.is_hidden && (
        <Button size="sm" variant="outline" disabled={pending} onClick={() => run(() => setHidden(tool.id, true, reason), "Hidden")}>
          Hide tool
        </Button>
      )}
      <Button size="sm" disabled={pending} onClick={() => run(() => resolveFlag(flagId), "Resolved")}>
        Resolve
      </Button>
    </li>
  );
}

export function AdminToolRow({
  tool,
}: {
  tool: { id: string; slug: string; name: string; status: string; is_hidden: boolean; hidden_reason: string | null; owner: { name: string; email: string } | null };
}) {
  const { pending, run } = useRun();
  const [transferring, setTransferring] = useState(false);
  const [email, setEmail] = useState("");
  return (
    <li className="space-y-2 py-2 text-sm">
      <div className="flex flex-wrap items-center gap-2">
        <Link href={`/tools/${tool.slug}`} className="font-semibold hover:underline">
          {tool.name}
        </Link>
        <span className="rounded-full bg-muted px-2 py-0.5 text-xs">{tool.status}</span>
        {tool.is_hidden && <span className="rounded-full bg-destructive/15 px-2 py-0.5 text-xs text-destructive">hidden{tool.hidden_reason ? `: ${tool.hidden_reason}` : ""}</span>}
        <span className="text-xs text-muted-foreground">owner: {tool.owner?.name ?? "?"}</span>
        <span className="ml-auto flex gap-2">
          <Button size="xs" variant="outline" disabled={pending} onClick={() => setTransferring((t) => !t)}>
            Transfer
          </Button>
          <Button
            size="xs"
            variant={tool.is_hidden ? "default" : "outline"}
            disabled={pending}
            onClick={() => run(() => setHidden(tool.id, !tool.is_hidden, tool.is_hidden ? undefined : "Hidden by admin"), tool.is_hidden ? "Visible again" : "Hidden")}
          >
            {tool.is_hidden ? "Unhide" : "Hide"}
          </Button>
        </span>
      </div>
      {transferring && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            run(() => transferOwnership(tool.id, email), "Ownership transferred", () => setTransferring(false));
          }}
        >
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="new.owner@example.com" className="h-8" />
          <Button size="sm" type="submit" disabled={pending || !email.includes("@")}>
            Transfer
          </Button>
        </form>
      )}
    </li>
  );
}

export function MakeAdminForm() {
  const { pending, run } = useRun();
  const [email, setEmail] = useState("");
  return (
    <form
      className="flex gap-2"
      onSubmit={(e) => {
        e.preventDefault();
        run(() => setAdminByEmail(email, true), "They're an admin now", () => setEmail(""));
      }}
    >
      <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder="colleague@example.com" className="max-w-xs" />
      <Button type="submit" variant="outline" disabled={pending || !email.includes("@")}>
        Make admin
      </Button>
    </form>
  );
}
