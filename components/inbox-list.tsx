import { UserAvatar } from "@/components/user-avatar";
import { timeAgo } from "@/lib/format";
import { describe, KIND_EMOJI, type InboxItem } from "@/lib/notifications";
import { cn } from "@/lib/utils";

/** A list of notifications. Each row opens through /inbox/open/[id], which marks it read. */
export function InboxList({ items }: { items: InboxItem[] }) {
  return (
    <ul className="divide-y-2 divide-border overflow-hidden rounded-2xl border-2 border-foreground bg-card">
      {items.map((n) => {
        const { text, target } = describe(n);
        const unread = !n.read_at;
        const quote = (n.kind === "comment" || n.kind === "reply") && n.comment && !n.comment.deleted_at ? n.comment.body : null;
        return (
          <li key={n.id}>
            <a
              href={`/inbox/open/${n.id}`}
              className={cn("flex items-start gap-3 px-4 py-3 transition-colors hover:bg-muted", unread && "bg-shed/25")}
            >
              <span className="relative shrink-0">
                <UserAvatar name={n.actor?.name ?? "Someone"} src={n.actor?.avatar_url ?? null} className="size-9 border" />
                <span className="absolute -right-1 -bottom-1 text-sm" aria-hidden>
                  {KIND_EMOJI[n.kind]}
                </span>
              </span>
              <span className="min-w-0 flex-1 text-sm">
                <span className="font-semibold">{n.actor?.name ?? "Someone"}</span> {text}{" "}
                {target && <span className="font-semibold">{target}</span>}
                {quote && <span className="mt-1 line-clamp-2 block text-muted-foreground">“{quote}”</span>}
                <span className="mt-0.5 block text-xs text-muted-foreground">{timeAgo(n.created_at)}</span>
              </span>
              {unread && <span className="mt-2 size-2.5 shrink-0 rounded-full bg-foreground" aria-label="Unread" />}
            </a>
          </li>
        );
      })}
    </ul>
  );
}
