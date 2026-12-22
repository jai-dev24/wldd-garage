"use client";

import { useEffect, useRef } from "react";
import { logEvent } from "@/lib/actions/engagement";

/** Logs a page view once per mount (deduped server-side per hour). */
export function TrackView({ toolId }: { toolId: string }) {
  const done = useRef(false);
  useEffect(() => {
    if (done.current) return;
    done.current = true;
    void logEvent(toolId, "view");
  }, [toolId]);
  return null;
}

/** An outbound link that logs an "open" event. */
export function TrackedLink({
  toolId,
  href,
  className,
  children,
}: {
  toolId: string;
  href: string;
  className?: string;
  children: React.ReactNode;
}) {
  return (
    <a
      href={href}
      target="_blank"
      rel="noopener noreferrer"
      className={className}
      onClick={() => void logEvent(toolId, "open")}
    >
      {children}
    </a>
  );
}
