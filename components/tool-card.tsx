import Link from "next/link";
import { ArrowBigUp, MessageCircle, Users } from "lucide-react";
import { StatusBadge, ToolTile, TypeBadge } from "@/components/badges";
import { UserAvatar } from "@/components/user-avatar";
import type { ToolCardRow } from "@/lib/queries";
import { cn } from "@/lib/utils";

export function ToolCard({ tool, className }: { tool: ToolCardRow; className?: string }) {
  return (
    <Link
      href={`/tools/${tool.slug}`}
      className={cn("card-pop group flex flex-col gap-3 p-4 focus-visible:outline-3 focus-visible:outline-shed", className)}
    >
      <div className="flex items-start gap-3">
        <ToolTile name={tool.name ?? ""} category={tool.category ?? "Other"} className="size-12" />
        <div className="min-w-0 flex-1">
          <h3 className="truncate font-heading text-lg leading-tight font-bold group-hover:underline">{tool.name}</h3>
          <p className="mt-0.5 line-clamp-2 text-sm text-muted-foreground">{tool.tagline}</p>
        </div>
      </div>
      <div className="flex flex-wrap items-center gap-1.5">
        <StatusBadge status={tool.status ?? "idea"} />
        <TypeBadge type={tool.type ?? "hosted"} />
      </div>
      <div className="mt-auto flex items-center justify-between pt-1 text-xs text-muted-foreground">
        <span className="flex min-w-0 items-center gap-1.5">
          <UserAvatar name={tool.owner_name} src={tool.owner_avatar} className="size-5 border" />
          <span className="truncate">{tool.owner_name}</span>
        </span>
        <span className="flex shrink-0 items-center gap-3">
          <span className="flex items-center gap-0.5" title="Upvotes">
            <ArrowBigUp className="size-4" /> {tool.upvote_count ?? 0}
          </span>
          <span className="flex items-center gap-0.5" title="People using it">
            <Users className="size-3.5" /> {tool.use_count ?? 0}
          </span>
          <span className="flex items-center gap-0.5" title="Comments">
            <MessageCircle className="size-3.5" /> {tool.comment_count ?? 0}
          </span>
        </span>
      </div>
    </Link>
  );
}

export function ToolGrid({ tools }: { tools: ToolCardRow[] }) {
  return (
    <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
      {tools.map((t) => (
        <ToolCard key={t.id} tool={t} />
      ))}
    </div>
  );
}

export function EmptyState({ emoji = "🕸️", title, children }: { emoji?: string; title: string; children?: React.ReactNode }) {
  return (
    <div className="rounded-2xl border-2 border-dashed border-border p-10 text-center">
      <div className="text-4xl">{emoji}</div>
      <p className="mt-2 font-heading text-lg font-bold">{title}</p>
      {children && <div className="mt-1 text-sm text-muted-foreground">{children}</div>}
    </div>
  );
}
