"use server";

import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { requireUser } from "@/lib/auth";
import { commentInputSchema, firstError } from "@/lib/validators";

type Result = { ok: true } | { ok: false, error: string };

async function toolPath(toolId: string) {
  const supabase = await createClient();
  const { data } = await supabase.from("tools").select("slug").eq("id", toolId).single();
  return data ? `/tools/${data.slug}` : "/";
}

export async function toggleUpvote(toolId: string, on: boolean): Promise<Result> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = on
    ? await supabase.from("upvotes").upsert({ tool_id: toolId, user_id: user.id }, { ignoreDuplicates: true })
    : await supabase.from("upvotes").delete().eq("tool_id", toolId).eq("user_id", user.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath(await toolPath(toolId));
  return { ok: true };
}

export async function toggleUse(toolId: string, on: boolean): Promise<Result> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = on
    ? await supabase.from("uses").upsert({ tool_id: toolId, user_id: user.id }, { ignoreDuplicates: true })
    : await supabase.from("uses").delete().eq("tool_id", toolId).eq("user_id", user.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath(await toolPath(toolId));
  return { ok: true };
}

export async function addComment(input: { tool_id: string; body: string; parent_id?: string | null }): Promise<Result> {
  const user = await requireUser();
  const parsed = commentInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.from("comments").insert({ ...parsed.data, author_id: user.id });
  if (error) return { ok: false, error: error.message };
  revalidatePath(await toolPath(parsed.data.tool_id));
  return { ok: true };
}

export async function deleteComment(commentId: string, toolId: string): Promise<Result> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase
    .from("comments")
    .update({ deleted_at: new Date().toISOString() })
    .eq("id", commentId);
  if (error) return { ok: false, error: error.message };
  revalidatePath(await toolPath(toolId));
  return { ok: true };
}

export async function logEvent(toolId: string, type: "view" | "open" | "run"): Promise<void> {
  const supabase = await createClient();
  await supabase.rpc("log_tool_event", { p_tool_id: toolId, p_type: type });
}

export async function flagTool(toolId: string, reason: string): Promise<Result> {
  const user = await requireUser();
  const clean = reason.trim();
  if (clean.length < 3) return { ok: false, error: "Tell the admins a bit more" };
  const supabase = await createClient();
  const { error } = await supabase.from("flags").insert({ tool_id: toolId, reporter_id: user.id, reason: clean.slice(0, 1000) });
  if (error) return { ok: false, error: error.message };
  return { ok: true };
}
