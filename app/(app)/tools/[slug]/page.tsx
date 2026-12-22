import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { ExternalLink, EyeOff, GitBranch, Pencil, Star, Video } from "lucide-react";
import { CategoryBadge, StatusBadge, ToolTile, TypeBadge } from "@/components/badges";
import { CopyButton } from "@/components/copy-button";
import { Markdown } from "@/components/markdown";
import { Comments, type CommentRow } from "@/components/tool/comments";
import { EmbedFrame } from "@/components/tool/embed-frame";
import { UpvoteButton, UseButton } from "@/components/tool/engagement-buttons";
import { FlagButton } from "@/components/tool/flag-button";
import { RefreshReadmeButton } from "@/components/tool/refresh-readme-button";
import { SetupGuide } from "@/components/tool/setup-guide";
import { TrackView, TrackedLink } from "@/components/tool/track";
import { UserAvatar } from "@/components/user-avatar";
import { requireUser } from "@/lib/auth";
import { WORKFLOW_LABEL, type WorkflowKind } from "@/lib/constants";
import { timeAgo } from "@/lib/format";
import { getToolPage } from "@/lib/queries";

export async function generateMetadata({ params }: PageProps<"/tools/[slug]">): Promise<Metadata> {
  const { slug } = await params;
  return { title: slug.replace(/-/g, " ") };
}

export default async function ToolPage({ params }: PageProps<"/tools/[slug]">) {
  const { slug } = await params;
  const user = await requireUser();
  const data = await getToolPage(slug, user.id);
  if (!data) notFound();

  const { tool, builders, stats } = data;
  const canEdit = user.is_admin || builders.some((b) => b.id === user.id);

  return (
    <article className="space-y-10">
      <TrackView toolId={tool.id} />

      {tool.is_hidden && (
        <div className="flex items-center gap-2 rounded-xl border-2 border-destructive bg-destructive/10 px-4 py-3 text-sm">
          <EyeOff className="size-4" />
          Hidden by an admin{tool.hidden_reason ? `: ${tool.hidden_reason}` : ""}. Only builders and admins can see this.
        </div>
      )}

      {/* Hero */}
      <header className="flex flex-col gap-6 md:flex-row md:items-start">
        <ToolTile name={tool.name} category={tool.category} className="size-20 text-4xl shadow-chunky" />
        <div className="min-w-0 flex-1 space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <StatusBadge status={tool.status} />
            <TypeBadge type={tool.type} />
            <CategoryBadge category={tool.category} />
          </div>
          <h1 className="font-heading text-4xl font-extrabold tracking-tight sm:text-5xl">{tool.name}</h1>
          {tool.tagline && <p className="max-w-2xl text-lg text-muted-foreground">{tool.tagline}</p>}
          <div className="flex flex-wrap items-center gap-2 text-sm">
            <span className="text-muted-foreground">by</span>
            {builders.map((b) => (
              <Link key={b.id} href={`/people/${b.id}`} className="flex items-center gap-1.5 rounded-full bg-muted py-0.5 pr-2.5 pl-0.5 hover:bg-shed">
                <UserAvatar name={b.name} src={b.avatar_url} className="size-6 border" />
                <span className="font-medium">{b.name}</span>
              </Link>
            ))}
          </div>
          {data.forkedFrom && (
            <p className="flex items-center gap-1 text-sm text-muted-foreground">
              <GitBranch className="size-4" /> Built on top of{" "}
              <Link href={`/tools/${data.forkedFrom.slug}`} className="font-medium underline">
                {data.forkedFrom.name}
              </Link>
            </p>
          )}
        </div>
        <div className="flex shrink-0 items-start gap-2">
          <UpvoteButton toolId={tool.id} upvoted={data.upvoted} count={stats.upvote_count ?? 0} />
          <UseButton toolId={tool.id} using={data.using} count={stats.use_count ?? 0} />
        </div>
      </header>

      <div className="grid gap-10 lg:grid-cols-[1fr_300px]">
        <div className="min-w-0 space-y-10">
          {/* How to use */}
          <section className="space-y-4">
            <h2 className="font-heading text-2xl font-bold">How to use it</h2>
            <HowToUse data={data} />
          </section>

          {data.screenshots.length > 0 && (
            <section className="space-y-3">
              <h2 className="font-heading text-2xl font-bold">Screenshots</h2>
              <div className="grid gap-3 sm:grid-cols-2">
                {data.screenshots.map((src) => (
                  // eslint-disable-next-line @next/next/no-img-element
                  <img key={src} src={src} alt="" className="rounded-xl border-2 border-foreground" />
                ))}
              </div>
            </section>
          )}

          {tool.description && (
            <section className="space-y-3">
              <h2 className="font-heading text-2xl font-bold">About</h2>
              <Markdown>{tool.description}</Markdown>
            </section>
          )}

          {tool.repo_url && (
            <section className="space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <h2 className="font-heading text-2xl font-bold">README</h2>
                <div className="flex items-center gap-3 text-xs text-muted-foreground">
                  {tool.readme_fetched_at && <span>synced {timeAgo(tool.readme_fetched_at)}</span>}
                  {canEdit && <RefreshReadmeButton toolId={tool.id} />}
                </div>
              </div>
              {tool.readme_cache ? (
                <div className="rounded-2xl border-2 border-border bg-card p-6">
                  <Markdown repo={{ url: tool.repo_url }}>{tool.readme_cache}</Markdown>
                </div>
              ) : (
                <p className="text-sm text-muted-foreground">No README pulled from GitHub yet.</p>
              )}
            </section>
          )}

          <Comments
            toolId={tool.id}
            comments={data.comments as CommentRow[]}
            viewerId={user.id}
            viewerIsAdmin={user.is_admin}
          />
        </div>

        {/* Sidebar */}
        <aside className="space-y-6 text-sm">
          {canEdit && (
            <Link
              href={`/tools/${tool.slug}/edit`}
              className="flex items-center justify-center gap-2 rounded-xl border-2 border-foreground bg-card px-4 py-2 font-semibold shadow-chunky-sm hover:bg-muted"
            >
              <Pencil className="size-4" /> Edit tool
            </Link>
          )}

          {tool.problem_solved && (
            <SideBlock title="Problem it solves">
              <p>{tool.problem_solved}</p>
            </SideBlock>
          )}

          {tool.useful_for.length > 0 && (
            <SideBlock title="Useful for">
              <div className="flex flex-wrap gap-1.5">
                {tool.useful_for.map((t) => (
                  <span key={t} className="rounded-full bg-muted px-2 py-0.5 text-xs font-medium">
                    {t}
                  </span>
                ))}
              </div>
            </SideBlock>
          )}

          {tool.tags.length > 0 && (
            <SideBlock title="Tags">
              <div className="flex flex-wrap gap-1.5">
                {tool.tags.map((t) => (
                  <Link key={t} href={`/?q=${encodeURIComponent(t)}`} className="rounded-full border border-border px-2 py-0.5 text-xs hover:bg-shed">
                    #{t}
                  </Link>
                ))}
              </div>
            </SideBlock>
          )}

          <SideBlock title="Numbers">
            <dl className="grid grid-cols-2 gap-2">
              <Stat label="Views (7d)" value={stats.views_7d ?? 0} />
              <Stat label="Opens (30d)" value={stats.opens_30d ?? 0} />
              {tool.repo_stars != null && <Stat label="GitHub stars" value={tool.repo_stars} icon={<Star className="size-3" />} />}
              <Stat label="Comments" value={data.comments.filter((c) => !c.deleted_at).length} />
            </dl>
          </SideBlock>

          {data.users.length > 0 && (
            <SideBlock title="Used by">
              <div className="flex flex-wrap gap-1">
                {data.users.map((u) => (
                  <Link key={u.id} href={`/people/${u.id}`} title={u.name}>
                    <UserAvatar name={u.name} src={u.avatar_url} className="size-7 border" />
                  </Link>
                ))}
              </div>
            </SideBlock>
          )}

          <SideBlock title="Details">
            <ul className="space-y-1 text-muted-foreground">
              <li>Added {timeAgo(tool.created_at)}</li>
              <li>Updated {timeAgo(tool.updated_at)}</li>
              {tool.last_commit_at && <li>Last commit {timeAgo(tool.last_commit_at)}</li>}
              {tool.repo_url && (
                <li>
                  <a href={tool.repo_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-1 underline">
                    <GitBranch className="size-3.5" /> Repo
                  </a>
                </li>
              )}
            </ul>
          </SideBlock>

          <FlagButton toolId={tool.id} />
        </aside>
      </div>
    </article>
  );
}

type PageData = NonNullable<Awaited<ReturnType<typeof getToolPage>>>;

function HowToUse({ data }: { data: PageData }) {
  const { tool } = data;
  const blocks: React.ReactNode[] = [];

  if (tool.type === "hosted" && tool.live_url) {
    blocks.push(
      <TrackedLink
        key="open"
        toolId={tool.id}
        href={tool.live_url}
        className="inline-flex items-center gap-2 rounded-xl border-2 border-foreground bg-shed px-5 py-3 text-base font-bold text-shed-foreground shadow-chunky transition-transform hover:-translate-y-0.5"
      >
        Open {tool.name} <ExternalLink className="size-4" />
      </TrackedLink>,
    );
  }

  if (tool.type === "embeddable" && tool.embed_html) {
    blocks.push(<EmbedFrame key="embed" toolId={tool.id} html={tool.embed_html} title={tool.name} />);
  }

  if (tool.type === "code" && tool.repo_url) {
    const clone = `git clone ${tool.repo_url}.git`;
    blocks.push(
      <div key="clone" className="flex items-center gap-2 rounded-xl border-2 border-foreground bg-foreground px-4 py-3 font-mono text-sm text-background">
        <span className="min-w-0 flex-1 truncate">$ {clone}</span>
        <CopyButton text={clone} className="border-background/30 bg-transparent text-background hover:bg-background/10" />
      </div>,
    );
  }

  if (tool.type === "ai_workflow") {
    blocks.push(
      <div key="flow" className="space-y-3">
        {tool.workflow_kind && (
          <p className="text-sm">
            <span className="font-semibold">{WORKFLOW_LABEL[tool.workflow_kind as WorkflowKind]}</span>
          </p>
        )}
        {tool.flow_text && (
          <div className="overflow-hidden rounded-xl border-2 border-foreground">
            <div className="flex items-center justify-between border-b-2 border-foreground bg-muted px-3 py-1.5 text-xs font-medium">
              <span>{tool.workflow_kind === "n8n" || tool.workflow_kind === "make" ? "Flow JSON" : "Prompt / skill"}</span>
              <CopyButton text={tool.flow_text} />
            </div>
            <pre className="max-h-96 overflow-auto bg-card p-4 font-mono text-xs whitespace-pre-wrap">{tool.flow_text}</pre>
          </div>
        )}
        {data.flowFileUrl && (
          <TrackedLink
            toolId={tool.id}
            href={data.flowFileUrl}
            className="inline-flex items-center gap-2 rounded-xl border-2 border-foreground bg-shed px-4 py-2 font-semibold text-shed-foreground shadow-chunky-sm"
          >
            Download flow file
          </TrackedLink>
        )}
      </div>,
    );
  }

  if (tool.setup_steps || data.guide.length) {
    blocks.push(<SetupGuide key="setup" toolId={tool.id} steps={tool.setup_steps} items={data.guide} />);
  }

  if (tool.access_notes) {
    blocks.push(
      <div key="access" className="rounded-xl border-2 border-dashed border-foreground/40 bg-shed/20 p-4 text-sm">
        <span className="font-semibold">🔑 Access you'll need: </span>
        {tool.access_notes}
      </div>,
    );
  }

  if (tool.demo_video_url) {
    blocks.push(
      <a key="demo" href={tool.demo_video_url} target="_blank" rel="noopener noreferrer" className="inline-flex items-center gap-2 text-sm font-medium underline">
        <Video className="size-4" /> Watch the demo
      </a>,
    );
  }

  if (!blocks.length) {
    return (
      <p className="text-sm text-muted-foreground">
        {tool.status === "idea" ? "It's just an idea for now. Upvote it if you want it to exist." : "The builders haven't added usage notes yet."}
      </p>
    );
  }
  return <div className="space-y-4">{blocks}</div>;
}

function SideBlock({ title, children }: { title: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <h3 className="text-xs font-bold tracking-wider text-muted-foreground uppercase">{title}</h3>
      {children}
    </div>
  );
}

function Stat({ label, value, icon }: { label: string; value: number; icon?: React.ReactNode }) {
  return (
    <div className="rounded-xl border border-border bg-card p-2">
      <dt className="flex items-center gap-1 text-[11px] text-muted-foreground">
        {icon}
        {label}
      </dt>
      <dd className="font-heading text-lg font-bold">{value}</dd>
    </div>
  );
}
