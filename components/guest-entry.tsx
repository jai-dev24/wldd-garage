"use client";

import { useEffect, useRef, useState } from "react";
import { Logo } from "@/components/logo";
import { createClient } from "@/lib/supabase/client";

type State = "working" | "busy";

async function enterAsGuest(next: string, fresh: boolean): Promise<boolean> {
  const supabase = createClient();
  if (fresh) {
    // Our guest account was wiped (nightly reset): drop the stale session first.
    await supabase.auth.signOut({ scope: "local" });
  } else {
    const { data } = await supabase.auth.getSession();
    if (data.session) {
      window.location.replace(next);
      return true;
    }
  }
  const { error } = await supabase.auth.signInAnonymously();
  if (error) return false;
  window.location.replace(next);
  return true;
}

export function GuestEntry({ next, fresh }: { next: string; fresh: boolean }) {
  const [state, setState] = useState<State>("working");
  const started = useRef(false);

  useEffect(() => {
    if (started.current) return;
    started.current = true;
    enterAsGuest(next, fresh).then((ok) => {
      if (!ok) setState("busy");
    });
  }, [next, fresh]);

  function retry() {
    setState("working");
    enterAsGuest(next, true).then((ok) => {
      if (!ok) setState("busy");
    });
  }

  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="card-pop w-full max-w-md p-8 text-center hover:translate-0">
        <Logo className="mx-auto mb-4 size-16" />
        <h1 className="font-heading text-3xl font-extrabold">WLDD Garage demo</h1>
        <p className="mt-3 text-muted-foreground">
          An internal Product Hunt for the tools a company builds itself. You&apos;re getting in as a guest; the
          people and tools are made up.
        </p>
        {state === "working" ? (
          <p className="mt-6 font-semibold" role="status">
            <span className="inline-block animate-spin">⚙️</span> Opening the garage…
          </p>
        ) : (
          <div className="mt-6" role="alert">
            <p className="font-semibold">The demo is busy right now 🚦</p>
            <p className="mt-1 text-sm text-muted-foreground">
              Too many guests arrived from your network in the last hour. Try again in a little while.
            </p>
            <button
              type="button"
              onClick={retry}
              className="mt-4 inline-block rounded-xl border-2 border-foreground bg-shed px-5 py-2.5 font-semibold text-shed-foreground shadow-chunky-sm"
            >
              Try again
            </button>
          </div>
        )}
        <noscript>
          <p className="mt-4 text-sm text-muted-foreground">The demo needs JavaScript switched on.</p>
        </noscript>
      </div>
    </main>
  );
}
