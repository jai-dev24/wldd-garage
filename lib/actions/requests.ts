"use server";

import { revalidatePath } from "next/cache";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";
import { firstError, requestInputSchema } from "@/lib/validators";

type R = { ok: boolean; error?: string };

export async function createRequest(input: unknown): Promise<R> {
  const user = await requireUser();
  const parsed = requestInputSchema.safeParse(input);
  if (!parsed.success) return { ok: false, error: firstError(parsed.error) };
  const supabase = await createClient();
  const { error } = await supabase.from("requests").insert({ ...parsed.data, requested_by: user.id });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/requests");
  revalidatePath("/me");
  return { ok: true };
}

export async function toggleRequestVote(requestId: string, on: boolean): Promise<R> {
  const user = await requireUser();
  const supabase = await createClient();
  const { error } = on
    ? await supabase.from("request_votes").upsert({ request_id: requestId, user_id: user.id }, { ignoreDuplicates: true })
    : await supabase.from("request_votes").delete().eq("request_id", requestId).eq("user_id", user.id);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/requests");
  revalidatePath("/me");
  return { ok: true };
}

export async function claimRequest(requestId: string, claim: boolean): Promise<R> {
  await requireUser();
  const supabase = await createClient();
  const { error } = await supabase.rpc("claim_request", { p_request_id: requestId, p_claim: claim });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/requests");
  revalidatePath("/me");
  return { ok: true };
}

export async function completeRequest(requestId: string, toolSlug: string): Promise<R> {
  await requireUser();
  const supabase = await createClient();
  let toolId: string | null = null;
  const slug = toolSlug.trim().replace(/^.*\/tools\//, "").replace(/[/?#].*$/, "");
  if (slug) {
    const { data } = await supabase.from("tools").select("id").eq("slug", slug).maybeSingle();
    if (!data) return { ok: false, error: `No tool at /tools/${slug}` };
    toolId = data.id;
  }
  const { error } = await supabase.rpc("complete_request", { p_request_id: requestId, p_tool_id: toolId as string /* null = done without a linked tool */ });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/requests");
  revalidatePath("/me");
  return { ok: true };
}

export async function setRequestStatus(requestId: string, status: "open" | "wontdo"): Promise<R> {
  await requireUser();
  const supabase = await createClient();
  const { error, count } = await supabase.from("requests").update({ status }, { count: "exact" }).eq("id", requestId);
  if (error) return { ok: false, error: error.message };
  if (!count) return { ok: false, error: "Only the requester or an admin can do that" };
  revalidatePath("/requests");
  revalidatePath("/me");
  return { ok: true };
}

export async function deleteRequest(requestId: string): Promise<R> {
  await requireUser();
  const supabase = await createClient();
  const { error, count } = await supabase.from("requests").delete({ count: "exact" }).eq("id", requestId);
  if (error) return { ok: false, error: error.message };
  if (!count) return { ok: false, error: "Only the requester or an admin can delete this" };
  revalidatePath("/requests");
  revalidatePath("/me");
  return { ok: true };
}
