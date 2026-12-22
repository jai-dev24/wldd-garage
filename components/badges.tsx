import { cn } from "@/lib/utils";
import {
  CATEGORY_EMOJI,
  STATUS_LABEL,
  TYPE_LABEL,
  type Category,
  type ToolStatus,
  type ToolType,
} from "@/lib/constants";

const STATUS_STYLE: Record<ToolStatus, string> = {
  idea: "bg-violet-200 text-violet-950",
  building: "bg-orange-200 text-orange-950",
  live: "bg-shed text-shed-foreground",
  archived: "bg-muted text-muted-foreground",
};

export function StatusBadge({ status, className }: { status: string; className?: string }) {
  const s = status as ToolStatus;
  return <span className={cn("sticker", STATUS_STYLE[s], className)}>{STATUS_LABEL[s] ?? status}</span>;
}

const TYPE_ICON: Record<ToolType, string> = {
  hosted: "🌐",
  embeddable: "🧩",
  code: "💾",
  ai_workflow: "🤖",
};

export function TypeBadge({ type, className }: { type: string; className?: string }) {
  const t = type as ToolType;
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full border border-border bg-background px-2 py-0.5 text-xs font-medium text-muted-foreground",
        className,
      )}
    >
      {TYPE_ICON[t]} {TYPE_LABEL[t] ?? type}
    </span>
  );
}

export function CategoryBadge({ category, className }: { category: string; className?: string }) {
  return (
    <span
      className={cn(
        "inline-flex items-center gap-1 rounded-full bg-muted px-2 py-0.5 text-xs font-medium text-foreground",
        className,
      )}
    >
      {CATEGORY_EMOJI[category as Category] ?? "🧃"} {category}
    </span>
  );
}

const TILE_COLORS = [
  "bg-shed",
  "bg-pink-300",
  "bg-sky-300",
  "bg-orange-300",
  "bg-violet-300",
  "bg-emerald-300",
  "bg-rose-300",
  "bg-amber-300",
];

/** A colourful square with the category emoji, used when a tool has no screenshot. */
export function ToolTile({ name, category, className }: { name: string; category: string; className?: string }) {
  let h = 0;
  for (const ch of name) h = (h * 31 + ch.charCodeAt(0)) >>> 0;
  return (
    <div
      className={cn(
        "flex shrink-0 items-center justify-center rounded-xl border-2 border-foreground text-2xl",
        TILE_COLORS[h % TILE_COLORS.length],
        className,
      )}
      aria-hidden
    >
      {CATEGORY_EMOJI[category as Category] ?? "🧃"}
    </div>
  );
}
