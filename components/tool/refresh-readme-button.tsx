"use client";

import { useTransition } from "react";
import { RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { refreshReadme } from "@/lib/actions/tools";
import { cn } from "@/lib/utils";

export function RefreshReadmeButton({ toolId }: { toolId: string }) {
  const [pending, start] = useTransition();
  return (
    <button
      type="button"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await refreshReadme(toolId);
          if (!res.ok) toast.error(res.error);
          else if (res.error) toast.warning(res.error);
          else toast.success("README synced from GitHub");
        })
      }
      className="inline-flex items-center gap-1 rounded-lg border border-border bg-background px-2 py-1 font-medium text-foreground hover:bg-muted"
    >
      <RefreshCw className={cn("size-3.5", pending && "animate-spin")} /> Refresh from GitHub
    </button>
  );
}
