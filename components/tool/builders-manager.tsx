"use client";

import { useState, useTransition } from "react";
import { X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { UserAvatar } from "@/components/user-avatar";
import { addBuilder, removeBuilder } from "@/lib/actions/tools";
import { ALLOWED_EMAIL_DOMAIN } from "@/lib/constants";

type Builder = { id: string; name: string; avatar_url: string | null; email: string };

export function BuildersManager({
  toolId,
  ownerId,
  builders,
  canManage,
  viewerId,
}: {
  toolId: string;
  ownerId: string;
  builders: Builder[];
  canManage: boolean;
  viewerId: string;
}) {
  const [email, setEmail] = useState("");
  const [pending, start] = useTransition();

  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-heading text-xl font-bold">Builders</h2>
        <p className="text-sm text-muted-foreground">Builders can edit the tool and show up on it. The owner can add or remove them.</p>
      </div>
      <ul className="space-y-2">
        {builders.map((b) => (
          <li key={b.id} className="flex items-center gap-3 rounded-xl border border-border bg-card px-3 py-2">
            <UserAvatar name={b.name} src={b.avatar_url} className="size-8" />
            <div className="min-w-0 flex-1">
              <div className="text-sm font-semibold">
                {b.name} {b.id === ownerId && <span className="ml-1 rounded bg-shed px-1.5 text-xs text-shed-foreground">owner</span>}
              </div>
              <div className="truncate text-xs text-muted-foreground">{b.email}</div>
            </div>
            {b.id !== ownerId && (canManage || b.id === viewerId) && (
              <button
                type="button"
                disabled={pending}
                aria-label={b.id === viewerId ? "Leave" : `Remove ${b.name}`}
                className="rounded p-1 hover:bg-muted"
                onClick={() =>
                  start(async () => {
                    const res = await removeBuilder(toolId, b.id);
                    if (!res.ok) toast.error(res.error);
                  })
                }
              >
                <X className="size-4" />
              </button>
            )}
          </li>
        ))}
      </ul>
      {canManage && (
        <form
          className="flex gap-2"
          onSubmit={(e) => {
            e.preventDefault();
            start(async () => {
              const res = await addBuilder(toolId, email);
              if (!res.ok) return void toast.error(res.error);
              setEmail("");
              toast.success("Builder added");
            });
          }}
        >
          <Input type="email" value={email} onChange={(e) => setEmail(e.target.value)} placeholder={`teammate@${ALLOWED_EMAIL_DOMAIN}`} className="bg-card" />
          <Button type="submit" disabled={pending || !email.includes("@")}>
            Add builder
          </Button>
        </form>
      )}
    </section>
  );
}
