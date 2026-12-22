"use client";

import { useOptimistic, useTransition } from "react";
import { ArrowBigUp, Check, Users } from "lucide-react";
import { toast } from "sonner";
import { toggleUpvote, toggleUse } from "@/lib/actions/engagement";
import { cn } from "@/lib/utils";

type State = { on: boolean; count: number };

function useToggle(initial: State, action: (on: boolean) => Promise<{ ok: boolean; error?: string }>) {
  const [state, setOptimistic] = useOptimistic(initial, (s, on: boolean) => ({
    on,
    count: s.count + (on ? 1 : -1),
  }));
  const [pending, start] = useTransition();
  const toggle = () =>
    start(async () => {
      const next = !state.on;
      setOptimistic(next);
      const res = await action(next);
      if (!res.ok) toast.error(res.error ?? "That didn't work");
    });
  return { state, pending, toggle };
}

export function UpvoteButton({ toolId, upvoted, count }: { toolId: string; upvoted: boolean; count: number }) {
  const { state, toggle } = useToggle({ on: upvoted, count }, (on) => toggleUpvote(toolId, on));
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={state.on}
      className={cn(
        "flex h-14 min-w-16 flex-col items-center justify-center rounded-xl border-2 border-foreground px-3 font-bold shadow-chunky-sm transition-transform active:translate-y-0.5",
        state.on ? "bg-shed text-shed-foreground" : "bg-card hover:bg-muted",
      )}
    >
      <ArrowBigUp className={cn("size-6", state.on && "fill-current")} />
      <span className="text-sm leading-none">{state.count}</span>
    </button>
  );
}

export function UseButton({ toolId, using, count }: { toolId: string; using: boolean; count: number }) {
  const { state, toggle } = useToggle({ on: using, count }, (on) => toggleUse(toolId, on));
  return (
    <button
      type="button"
      onClick={toggle}
      aria-pressed={state.on}
      className={cn(
        "flex h-14 items-center gap-2 rounded-xl border-2 border-foreground px-4 font-semibold shadow-chunky-sm transition-transform active:translate-y-0.5",
        state.on ? "bg-foreground text-background" : "bg-card hover:bg-muted",
      )}
    >
      {state.on ? <Check className="size-5" /> : <Users className="size-5" />}
      <span className="text-left leading-tight">
        <span className="block text-sm">{state.on ? "I use this" : "I use this?"}</span>
        <span className="block text-xs font-normal opacity-70">
          {state.count} {state.count === 1 ? "person" : "people"}
        </span>
      </span>
    </button>
  );
}
