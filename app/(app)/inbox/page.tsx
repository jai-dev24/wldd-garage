import type { Metadata } from "next";
import { InboxList } from "@/components/inbox-list";
import { EmptyState } from "@/components/tool-card";
import { Button } from "@/components/ui/button";
import { markAllRead } from "@/lib/actions/notifications";
import { requireUser } from "@/lib/auth";
import { getInbox } from "@/lib/notifications";

export const metadata: Metadata = { title: "Inbox" };

export default async function InboxPage() {
  const user = await requireUser();
  const items = await getInbox(user.id, 100);
  const unread = items.filter((n) => !n.read_at).length;

  return (
    <div className="mx-auto max-w-2xl space-y-6">
      <div className="flex flex-wrap items-end justify-between gap-3">
        <div>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight">🔔 Inbox</h1>
          <p className="text-muted-foreground">
            Comments, people using your tools, and news on your wishes.
            {unread > 0 ? ` ${unread} new.` : ""}
          </p>
        </div>
        {unread > 0 && (
          <form action={markAllRead}>
            <Button type="submit" variant="outline" className="border-2 border-foreground">
              Mark all as read
            </Button>
          </form>
        )}
      </div>
      {items.length ? (
        <InboxList items={items} />
      ) : (
        <EmptyState emoji="📭" title="Nothing yet">
          When someone comments on your tool, starts using it, or picks up your wish, you'll hear about it here.
        </EmptyState>
      )}
    </div>
  );
}
