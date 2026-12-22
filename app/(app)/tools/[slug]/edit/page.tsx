import type { Metadata } from "next";
import Link from "next/link";
import { notFound, redirect } from "next/navigation";
import { ToolForm } from "@/components/tool-form";
import { BuildersManager } from "@/components/tool/builders-manager";
import { DeleteToolButton } from "@/components/tool/delete-tool-button";
import { requireUser } from "@/lib/auth";
import { parseGuideFiles } from "@/lib/guide";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit tool" };

export default async function EditToolPage({ params }: PageProps<"/tools/[slug]/edit">) {
  const { slug } = await params;
  const user = await requireUser();
  const supabase = await createClient();
  const { data: tool } = await supabase.from("tools").select("*").eq("slug", slug).maybeSingle();
  if (!tool) notFound();

  const { data: builderRows } = await supabase
    .from("tool_builders")
    .select("profile:profiles(id, name, avatar_url, email)")
    .eq("tool_id", tool.id);
  const builders = (builderRows ?? []).map((b) => b.profile).filter((p): p is NonNullable<typeof p> => Boolean(p));
  const isOwner = tool.owner_id === user.id;
  if (!user.is_admin && !builders.some((b) => b.id === user.id)) redirect(`/tools/${slug}`);

  return (
    <div className="mx-auto max-w-3xl space-y-10">
      <div>
        <Link href={`/tools/${slug}`} className="text-sm text-muted-foreground hover:underline">
          ← {tool.name}
        </Link>
        <h1 className="mt-1 font-heading text-4xl font-extrabold tracking-tight">Edit {tool.name}</h1>
      </div>

      <ToolForm
        userId={user.id}
        toolId={tool.id}
        initial={{
          name: tool.name,
          slug: tool.slug,
          tagline: tool.tagline,
          description: tool.description,
          type: tool.type as never,
          category: tool.category as never,
          tags: tool.tags,
          status: tool.status as never,
          live_url: tool.live_url,
          repo_url: tool.repo_url,
          demo_video_url: tool.demo_video_url,
          embed_html: tool.embed_html,
          flow_text: tool.flow_text,
          flow_file_path: tool.flow_file_path,
          workflow_kind: tool.workflow_kind as never,
          setup_steps: tool.setup_steps,
          guide_files: parseGuideFiles(tool.guide_files),
          access_notes: tool.access_notes,
          useful_for: tool.useful_for,
          problem_solved: tool.problem_solved,
          readme_cache: tool.readme_cache,
          repo_stars: tool.repo_stars,
          last_commit_at: tool.last_commit_at,
          screenshot_paths: tool.screenshot_paths,
        }}
      />

      <BuildersManager toolId={tool.id} ownerId={tool.owner_id} builders={builders} canManage={isOwner || user.is_admin} viewerId={user.id} />

      {(isOwner || user.is_admin) && (
        <section className="space-y-3 rounded-2xl border-2 border-destructive/50 p-5">
          <h2 className="font-heading text-xl font-bold">Danger zone</h2>
          <p className="text-sm text-muted-foreground">
            Retired it? Set the status to <strong>Archived</strong> instead so people can still find the history. Deleting
            removes it with its upvotes and comments.
          </p>
          <DeleteToolButton toolId={tool.id} name={tool.name} />
        </section>
      )}
    </div>
  );
}
