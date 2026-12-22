"use client";

import { useEffect, useRef, useState } from "react";
import { Maximize2, Minimize2, RotateCcw } from "lucide-react";
import { logEvent } from "@/lib/actions/engagement";
import { cn } from "@/lib/utils";

/**
 * Runs a single-file HTML tool in a sandboxed iframe.
 * No allow-same-origin: the tool gets an opaque origin, so it cannot read the Garage's cookies,
 * localStorage or Supabase session, and cannot call our APIs as the user.
 */
export function EmbedFrame({ toolId, html, title }: { toolId: string; html: string; title: string }) {
  const frame = useRef<HTMLIFrameElement>(null);
  const ran = useRef(false);
  const [key, setKey] = useState(0);
  const [tall, setTall] = useState(false);

  useEffect(() => {
    // An iframe click moves focus to it and blurs the window: count that as a "run".
    const onBlur = () => {
      if (!ran.current && document.activeElement === frame.current) {
        ran.current = true;
        void logEvent(toolId, "run");
      }
    };
    window.addEventListener("blur", onBlur);
    return () => window.removeEventListener("blur", onBlur);
  }, [toolId]);

  return (
    <div className="overflow-hidden rounded-2xl border-2 border-foreground bg-card shadow-chunky">
      <div className="flex items-center gap-2 border-b-2 border-foreground bg-muted px-3 py-2 text-xs">
        <span className="flex gap-1.5" aria-hidden>
          <span className="size-3 rounded-full border border-foreground bg-rose-300" />
          <span className="size-3 rounded-full border border-foreground bg-amber-300" />
          <span className="size-3 rounded-full border border-foreground bg-emerald-300" />
        </span>
        <span className="font-medium">{title}</span>
        <span className="text-muted-foreground">· sandboxed, can't see your account</span>
        <span className="ml-auto flex gap-1">
          <button type="button" onClick={() => setKey((k) => k + 1)} className="rounded p-1 hover:bg-background" aria-label="Reload tool">
            <RotateCcw className="size-3.5" />
          </button>
          <button type="button" onClick={() => setTall((t) => !t)} className="rounded p-1 hover:bg-background" aria-label={tall ? "Shrink" : "Expand"}>
            {tall ? <Minimize2 className="size-3.5" /> : <Maximize2 className="size-3.5" />}
          </button>
        </span>
      </div>
      <iframe
        key={key}
        ref={frame}
        title={title}
        srcDoc={html}
        sandbox="allow-scripts allow-forms allow-downloads allow-modals allow-popups"
        allow="clipboard-write"
        referrerPolicy="no-referrer"
        loading="lazy"
        className={cn("block w-full bg-white", tall ? "h-[80vh]" : "h-[520px]")}
      />
    </div>
  );
}
