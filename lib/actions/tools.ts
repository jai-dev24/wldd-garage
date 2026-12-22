"use server";

import { revalidatePath } from "next/cache";
import { redirect } from "next/navigation";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { fetchRepoPreview, GitHubError, parseRepoUrl, type RepoPreview } from "@/lib/github";
import { notifyToolPublished } from "@/lib/notify";
import { scanFields, type SecretFinding } from "@/lib/secret-scan";
import { firstError, toolInputSchema, type ToolInput } from "@/lib/validators";

export type SaveToolResult =
  | { ok: true; slug: string }
  | { ok: false; error: string; secrets?: SecretFinding[] };

/** GitHub URL → prefilled fields. Called from the submit form. */
export async function previewRepo(url: string): Promise<{ ok: true; data: RepoPreview } | { ok: false; error: string }> {
  await requireUser();
  const ref = parseRepoUrl(url);
  if (!ref) return { ok: false, error: "That doesn't look like a github.com/owner/repo URL" };
  try {
    return { ok: true, data: await fetchRepoPreview(ref) };
  } catch (e) {
    return { ok: false, error: e instanceof GitHubError ? e.message : "Couldn't reach GitHub" };
  }
}

export async function saveTool(input: ToolInput, toolId?: string): Promise<SaveToolResult> {
  const user = await requireUser();
  const parsed = toolInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const { acknowledge_secrets, ...v } = parsed.data;

  // Re-read the repo on the server so README/stars come from GitHub, not the browser.
  if (v.repo_url) {
    const ref = parseRepoUrl(v.repo_url);
    if (ref) {
      try {
        const gh = await fetchRepoPreview(ref);
        v.repo_url = gh.repoUrl;
        v.readme_cache = gh.readme;
        v.repo_stars = gh.stars;
        v.last_commit_at = gh.lastCommitAt;
      } catch {
        // GitHub down / rate-limited: keep what the form had.
      }
    }
  } else {
    v.readme_cache = null;
    v.repo_stars = null;
    v.last_commit_at = null;
  }

  // Only keep fields relevant to the chosen type.
  if (v.type !== "embeddable") v.embed_html = null;
  if (v.type !== "ai_workflow") {
    v.flow_text = null;
    v.flow_file_path = null;
    v.workflow_kind = null;
  }

  const findings = scanFields({
    README: v.readme_cache,
    Description: v.description,
    "Setup steps": v.setup_steps,
    "Embed code": v.embed_html,
    "Prompt / flow": v.flow_text,
    "Access notes": v.access_notes,
    "Setup guide": v.guide_files.map((g) => (g.kind === "link" ? `${g.label} ${g.url}` : g.label)).join("\n") || null,
  });
  if (findings.length && !acknowledge_secrets) {
    return {
      ok: false,
      error: "This looks like it contains secrets. Remove them, or confirm they're safe to share.",
      secrets: findings,
    };
  }

  const row = {
    ...v,
    readme_fetched_at: v.repo_url && v.readme_cache ? new Date().toISOString() : null,
    secret_warnings: findings,
  };

  const supabase = await createClient();
  if (toolId) {
    const { data: before } = await supabase.from("tools").select("status, slug").eq("id", toolId).single();
    const { error } = await supabase.from("tools").update(row).eq("id", toolId);
    if (error) return { ok: false, error: friendlyDbError(error) };
    if (before && before.status !== "live" && v.status === "live") await notifyToolPublished(v);
    revalidatePath(`/tools/${before?.slug ?? v.slug}`);
  } else {
    const { error } = await supabase.from("tools").insert({ ...row, owner_id: user.id });
    if (error) return { ok: false, error: friendlyDbError(error) };
    if (v.status === "live") await notifyToolPublished(v);
  }
  revalidatePath("/");
  revalidatePath(`/tools/${v.slug}`);
  revalidatePath(`/people/${user.id}`);
  return { ok: true, slug: v.slug };
}

export async function refreshReadme(toolId: string): Promise<{ ok: boolean; error?: string }> {
  await requireUser();
  const supabase = await createClient();
  const { data: tool } = await supabase.from("tools").select("repo_url, slug").eq("id", toolId).single();
  const ref = tool?.repo_url ? parseRepoUrl(tool.repo_url) : null;
  if (!tool || !ref) return { ok: false, error: "No repo linked" };
  try {
    const gh = await fetchRepoPreview(ref);
    const findings = scanFields({ README: gh.readme });
    const { error } = await supabase
      .from("tools")
      .update({
        readme_cache: gh.readme,
        readme_fetched_at: new Date().toISOString(),
        repo_stars: gh.stars,
        last_commit_at: gh.lastCommitAt,
        secret_warnings: findings,
      })
      .eq("id", toolId);
    if (error) return { ok: false, error: friendlyDbError(error) };
    revalidatePath(`/tools/${tool.slug}`);
    return { ok: true, error: findings.length ? `Synced, but the README may contain ${findings.length} secret(s). Check it on GitHub.` : undefined };
  } catch (e) {
    return { ok: false, error: e instanceof GitHubError ? e.message : "Couldn't reach GitHub" };
  }
}

export async function deleteTool(toolId: string) {
  const user = await requireUser();
  const supabase = await createClient();
  const { error, count } = await supabase.from("tools").delete({ count: "exact" }).eq("id", toolId);
  if (error) return { ok: false, error: friendlyDbError(error) };
  if (!count) return { ok: false, error: "Only the owner or an admin can delete this" };
  revalidatePath("/");
  revalidatePath(`/people/${user.id}`);
  redirect(`/people/${user.id}`);
}

export async function addBuilder(toolId: string, email: string): Promise<{ ok: boolean; error?: string }> {
  await requireUser();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", email.trim().toLowerCase())
    .maybeSingle();
  if (!profile) return { ok: false, error: "Nobody with that email has signed in to WLDD Garage yet" };
  const { error } = await supabase.from("tool_builders").insert({ tool_id: toolId, profile_id: profile.id });
  if (error) return { ok: false, error: error.code === "23505" ? "Already a builder" : friendlyDbError(error) };
  revalidatePath("/tools", "layout");
  return { ok: true };
}

export async function removeBuilder(toolId: string, profileId: string): Promise<{ ok: boolean; error?: string }> {
  await requireUser();
  const supabase = await createClient();
  const { error, count } = await supabase
    .from("tool_builders")
    .delete({ count: "exact" })
    .eq("tool_id", toolId)
    .eq("profile_id", profileId);
  if (error) return { ok: false, error: friendlyDbError(error) };
  if (!count) return { ok: false, error: "Can't remove that builder (owners stay; only owners can remove others)" };
  revalidatePath("/tools", "layout");
  return { ok: true };
}

function friendlyDbError(error: { code?: string; message: string }) {
  if (error.code === "23505") return "That URL slug is taken. Pick another.";
  if (error.code === "23514") return "Some required fields for this type are missing.";
  if (error.code === "42501") return "You don't have permission to do that.";
  return error.message;
}
