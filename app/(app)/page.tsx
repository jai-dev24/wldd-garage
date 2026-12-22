import Link from "next/link";
import { Suspense } from "react";
import { SearchBar } from "@/components/search-bar";
import { EmptyState, ToolCard, ToolGrid } from "@/components/tool-card";
import { CATEGORIES, CATEGORY_EMOJI } from "@/lib/constants";
import { getCategoryCounts, getHomeRails, searchTools, type ToolCardRow } from "@/lib/queries";
import { cn } from "@/lib/utils";

export default async function HomePage({ searchParams }: PageProps<"/">) {
  const sp = await searchParams;
  const q = typeof sp.q === "string" && sp.q.trim() ? sp.q.trim() : null;
  const category =
    typeof sp.category === "string" && (CATEGORIES as readonly string[]).includes(sp.category) ? sp.category : null;
  const filtering = Boolean(q || category);

  const counts = await getCategoryCounts();

  return (
    <div className="space-y-8">
      <section className="space-y-5">
        <div>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">
            What did we <span className="highlight">build</span>?
          </h1>
          <p className="mt-2 text-muted-foreground">
            Apps, scripts, automations and AI workflows made by people at WLDD. Use them, upvote them, build on them.
          </p>
        </div>
        <Suspense>
          <SearchBar />
        </Suspense>
        <CategoryChips active={category} q={q} counts={counts} />
      </section>

      {filtering ? <Results q={q} category={category} /> : <Rails />}
    </div>
  );
}

function CategoryChips({ active, q, counts }: { active: string | null; q: string | null; counts: Record<string, number> }) {
  const href = (c: string | null) => {
    const p = new URLSearchParams();
    if (q) p.set("q", q);
    if (c) p.set("category", c);
    return p.size ? `/?${p}` : "/";
  };
  return (
    <div className="flex flex-wrap gap-2">
      <Link
        href={href(null)}
        className={cn(
          "rounded-full border-2 border-foreground px-3 py-1 text-sm font-medium transition-colors",
          !active ? "bg-foreground text-background" : "bg-card hover:bg-muted",
        )}
      >
        All
      </Link>
      {CATEGORIES.map((c) => (
        <Link
          key={c}
          href={href(active === c ? null : c)}
          className={cn(
            "rounded-full border-2 border-foreground px-3 py-1 text-sm font-medium transition-colors",
            active === c ? "bg-shed text-shed-foreground shadow-chunky-sm" : "bg-card hover:bg-muted",
          )}
        >
          {CATEGORY_EMOJI[c]} {c}
          {counts[c] ? <span className="ml-1 text-xs opacity-60">{counts[c]}</span> : null}
        </Link>
      ))}
    </div>
  );
}

async function Results({ q, category }: { q: string | null; category: string | null }) {
  const tools = await searchTools(q, category);
  return (
    <section className="space-y-4">
      <h2 className="font-heading text-xl font-bold">
        {tools.length} {tools.length === 1 ? "tool" : "tools"}
        {q ? <> matching “{q}”</> : null}
        {category ? <> in {category}</> : null}
      </h2>
      {tools.length ? (
        <ToolGrid tools={tools} />
      ) : (
        <EmptyState emoji="🔍" title="Nothing in the garage for that yet">
          Someone might want it too.{" "}
          <Link href={`/requests?new=${encodeURIComponent(q ?? "")}`} className="font-medium underline">
            Add it to the wishlist
          </Link>{" "}
          or{" "}
          <Link href="/submit" className="font-medium underline">
            build it
          </Link>
          .
        </EmptyState>
      )}
    </section>
  );
}

async function Rails() {
  const { fresh, popular, building, all } = await getHomeRails();
  if (!all.length && !building.length) {
    return (
      <EmptyState emoji="🔧" title="Nothing in the garage yet. Build something weird.">
        <Link href="/submit" className="font-medium underline">
          Submit the first tool
        </Link>
      </EmptyState>
    );
  }
  return (
    <div className="space-y-10">
      <Rail title="✨ New this week" tools={fresh} empty="Quiet week. Be the first to ship something." />
      <Rail title="🔥 Most used" tools={popular} empty="Nobody's marked anything as used yet." />
      <Rail title="🔨 Building now" tools={building} empty="No works in progress. Suspicious." />
      <section className="space-y-4">
        <h2 className="font-heading text-2xl font-bold">Everything</h2>
        <ToolGrid tools={all} />
      </section>
    </div>
  );
}

function Rail({ title, tools, empty }: { title: string; tools: ToolCardRow[]; empty: string }) {
  return (
    <section className="space-y-4">
      <h2 className="font-heading text-2xl font-bold">{title}</h2>
      {tools.length ? (
        <div className="-mx-4 flex snap-x gap-4 overflow-x-auto px-4 pt-1 pb-3">
          {tools.map((t) => (
            <ToolCard key={t.id} tool={t} className="w-72 shrink-0 snap-start" />
          ))}
        </div>
      ) : (
        <p className="text-sm text-muted-foreground">{empty}</p>
      )}
    </section>
  );
}
