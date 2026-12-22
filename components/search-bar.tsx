"use client";

import { useEffect, useState, useTransition } from "react";
import { usePathname, useRouter, useSearchParams } from "next/navigation";
import { Search, X } from "lucide-react";

export function SearchBar() {
  const router = useRouter();
  const pathname = usePathname();
  const params = useSearchParams();
  const [value, setValue] = useState(params.get("q") ?? "");
  const [pending, startTransition] = useTransition();

  useEffect(() => {
    if (value.trim() === (params.get("q") ?? "")) return;
    const t = setTimeout(() => {
      const next = new URLSearchParams(params.toString());
      if (value.trim()) next.set("q", value.trim());
      else next.delete("q");
      startTransition(() => router.replace(`${pathname}${next.size ? `?${next}` : ""}`, { scroll: false }));
    }, 250);
    return () => clearTimeout(t);
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [value]);

  return (
    <div className="relative">
      <Search className="pointer-events-none absolute top-1/2 left-4 size-5 -translate-y-1/2 text-muted-foreground" />
      <input
        value={value}
        onChange={(e) => setValue(e.target.value)}
        placeholder="Search tools, tags, problems… (try “caption” or “invoice”)"
        aria-label="Search tools"
        className="h-14 w-full rounded-2xl border-2 border-foreground bg-card pr-12 pl-12 text-base shadow-chunky outline-none placeholder:text-muted-foreground focus:ring-4 focus:ring-shed"
      />
      {pending && (
        <span className="absolute top-1/2 right-12 -translate-y-1/2 text-xs text-muted-foreground">…</span>
      )}
      {value && (
        <button
          type="button"
          onClick={() => setValue("")}
          aria-label="Clear search"
          className="absolute top-1/2 right-4 -translate-y-1/2 rounded-full p-1 hover:bg-muted"
        >
          <X className="size-4" />
        </button>
      )}
    </div>
  );
}
