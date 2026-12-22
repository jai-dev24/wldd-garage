"use server";

import { revalidatePath } from "next/cache";
import { requireAdmin } from "@/lib/auth";
import { ALLOWED_EMAIL_DOMAIN } from "@/lib/constants";
import { createClient } from "@/lib/supabase/server";

type R = { ok: boolean; error?: string };

// Every action re-checks admin here AND in the database function (assert_admin).
export async function setHidden(toolId: string, hidden: boolean, reason?: string): Promise<R> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_tool_hidden", { p_tool_id: toolId, p_hidden: hidden, p_reason: reason ?? undefined });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function resolveFlag(flagId: string): Promise<R> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("resolve_flag", { p_flag_id: flagId });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin");
  return { ok: true };
}

export async function transferOwnership(toolId: string, newOwnerEmail: string): Promise<R> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: profile } = await supabase
    .from("profiles")
    .select("id")
    .eq("email", newOwnerEmail.trim().toLowerCase())
    .maybeSingle();
  if (!profile) return { ok: false, error: "No one with that email has signed in yet" };
  const { error } = await supabase.rpc("transfer_tool_ownership", { p_tool_id: toolId, p_new_owner: profile.id });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function setAdmin(profileId: string, isAdmin: boolean): Promise<R> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("set_admin", { p_profile_id: profileId, p_is_admin: isAdmin });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin", "layout");
  return { ok: true };
}

export async function setAdminByEmail(email: string, isAdmin: boolean): Promise<R> {
  await requireAdmin();
  const supabase = await createClient();
  const { data: profile } = await supabase.from("profiles").select("id").eq("email", email.trim().toLowerCase()).maybeSingle();
  if (!profile) return { ok: false, error: "No one with that email has signed in yet" };
  return setAdmin(profile.id, isAdmin);
}

// ---------- users ----------

export async function updateUser(id: string, input: { name: string; team: string; role: string }): Promise<R> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_update_user", { p_id: id, p_name: input.name, p_team: input.team, p_role: input.role });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/users", "layout");
  return { ok: true };
}

export async function setUserActive(id: string, active: boolean, reason?: string): Promise<R> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.rpc("admin_set_user_active", { p_id: id, p_active: active, p_reason: reason ?? undefined });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/users", "layout");
  return { ok: true };
}

export async function deleteUser(id: string, transferToEmail?: string): Promise<R> {
  await requireAdmin();
  const supabase = await createClient();
  let transferTo: string | undefined;
  if (transferToEmail?.trim()) {
    const { data: p } = await supabase.from("profiles").select("id").eq("email", transferToEmail.trim().toLowerCase()).maybeSingle();
    if (!p) return { ok: false, error: "No one with that email has signed in yet" };
    transferTo = p.id;
  }
  const { error } = await supabase.rpc("admin_delete_user", { p_id: id, p_transfer_to: transferTo });
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function inviteUser(input: { email: string; name: string; team: string; role: string; makeAdmin: boolean }): Promise<R> {
  const admin = await requireAdmin();
  const email = input.email.trim().toLowerCase();
  if (!email.endsWith(`@${ALLOWED_EMAIL_DOMAIN}`)) return { ok: false, error: `Only @${ALLOWED_EMAIL_DOMAIN} emails can be added` };
  const supabase = await createClient();
  const { data: existing } = await supabase.from("profiles").select("id").eq("email", email).maybeSingle();
  if (existing) return { ok: false, error: "They already have an account. Edit them in the list instead." };
  const { error } = await supabase.from("user_invites").insert({
    email,
    name: input.name.trim() || null,
    team: input.team.trim() || null,
    role: input.role.trim() || null,
    make_admin: input.makeAdmin,
    invited_by: admin.id,
  });
  if (error) return { ok: false, error: error.code === "23505" ? "Already added" : error.message };
  revalidatePath("/admin/users");
  return { ok: true };
}

export async function removeInvite(email: string): Promise<R> {
  await requireAdmin();
  const supabase = await createClient();
  const { error } = await supabase.from("user_invites").delete().eq("email", email);
  if (error) return { ok: false, error: error.message };
  revalidatePath("/admin/users");
  return { ok: true };
}
