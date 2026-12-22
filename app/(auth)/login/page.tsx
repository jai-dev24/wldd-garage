import type { Metadata } from "next";
import { GoogleButton } from "./google-button";
import { Logo } from "@/components/logo";
import { ALLOWED_EMAIL_DOMAIN } from "@/lib/constants";

export const metadata: Metadata = { title: "Sign in" };

const WHAT = [
  { emoji: "🌐", title: "Apps", text: "Live web tools you can open and use right now." },
  { emoji: "🧩", title: "Mini tools", text: "Small single-page tools that run right inside the Garage." },
  { emoji: "💾", title: "Code & scripts", text: "Repos with a README and setup steps, ready to clone." },
  { emoji: "🤖", title: "AI workflows", text: "Claude skills, prompt chains, n8n and Make flows." },
];

const HOW = [
  { step: "1", title: "Find it", text: "Search before you build. Someone at WLDD may already have solved it." },
  { step: "2", title: "Use it", text: "Every tool has a setup guide, the people who built it, and comments for questions." },
  { step: "3", title: "Share yours", text: "Built something? Paste your GitHub link or upload it. Takes two minutes." },
  { step: "4", title: "Make a wish", text: "Need a tool that doesn't exist? Post it on the wishlist. A builder can pick it up." },
];

export default async function LoginPage({ searchParams }: PageProps<"/login">) {
  const { next } = await searchParams;
  return (
    <main className="mx-auto grid w-full max-w-6xl flex-1 items-center gap-10 p-6 py-10 md:grid-cols-[1.3fr_1fr] md:items-start md:gap-12 lg:gap-16">
      {/* What is this? */}
      <section className="space-y-8 md:pt-4">
        <div className="space-y-4">
          <Logo className="size-20 drop-shadow-[3px_3px_0_var(--foreground)]" />
          <h1 className="font-heading text-5xl font-extrabold tracking-tight sm:text-6xl">
            WLDD <span className="highlight">Garage</span>
          </h1>
          <p className="max-w-xl text-lg text-muted-foreground">
            WLDD's private home for everything our people build: apps, scripts, automations and AI workflows. See who's
            building what, use each other's tools, and stop rebuilding the same thing twice.
          </p>
          <p className="max-w-xl text-sm text-muted-foreground">
            Think of it as our own internal Product Hunt, or open source that never leaves the company.
          </p>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-bold tracking-widest text-muted-foreground uppercase">What's in here</h2>
          <div className="grid gap-3 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
            {WHAT.map((w) => (
              <div key={w.title} className="flex gap-3 rounded-xl border-2 border-border bg-card p-3">
                <span className="text-2xl" aria-hidden>
                  {w.emoji}
                </span>
                <div>
                  <div className="font-heading font-bold">{w.title}</div>
                  <div className="text-sm text-muted-foreground">{w.text}</div>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div>
          <h2 className="mb-3 text-xs font-bold tracking-widest text-muted-foreground uppercase">How it works</h2>
          <ol className="grid gap-3 sm:grid-cols-2 md:grid-cols-1 lg:grid-cols-2">
            {HOW.map((h) => (
              <li key={h.step} className="flex gap-3">
                <span className="flex size-7 shrink-0 items-center justify-center rounded-full border-2 border-foreground bg-shed text-sm font-extrabold text-shed-foreground">
                  {h.step}
                </span>
                <div>
                  <div className="font-heading font-bold">{h.title}</div>
                  <div className="text-sm text-muted-foreground">{h.text}</div>
                </div>
              </li>
            ))}
          </ol>
        </div>
      </section>

      {/* Sign in */}
      <section className="card-pop order-first w-full p-8 hover:translate-0 md:sticky md:top-10 md:order-none md:mt-24">
        <h2 className="font-heading text-2xl font-extrabold tracking-tight">Step inside 👋</h2>
        <p className="mt-2 text-sm text-muted-foreground">
          Sign in with your work Google account. Nothing here is visible outside WLDD.
        </p>
        <div className="mt-6">
          <GoogleButton next={typeof next === "string" ? next : undefined} />
        </div>
        <p className="mt-4 text-center text-xs text-muted-foreground">
          Only <span className="font-semibold text-foreground">@{ALLOWED_EMAIL_DOMAIN}</span> Google accounts can get in.
        </p>
        <ul className="mt-6 space-y-1.5 border-t-2 border-dashed border-border pt-5 text-sm text-muted-foreground">
          <li>🔒 Private to WLDD. Files and setup guides never leave the company.</li>
          <li>🙌 Free for everyone on the team. No setup needed.</li>
          <li>💬 Stuck? Ask right on the tool's page.</li>
        </ul>
      </section>
    </main>
  );
}
