import "server-only";
import { cache } from "react";
import { redirect } from "next/navigation";
import { createClient } from "@/lib/supabase/server";
import { isAllowedEmail } from "@/lib/constants";
import { DEMO_MODE, isGuestClaims } from "@/lib/demo";

export type CurrentUser = {
  id: string;
  email: string;
  name: string;
  avatar_url: string | null;
  team: string | null;
  is_admin: boolean;
  is_active: boolean;
};

/** The signed-in company member, or null. Verifies the JWT (getClaims) and the domain. */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  const claims = data?.claims;
  if (!claims?.sub) return null;
  if (!isAllowedEmail(claims.email as string | undefined) && !isGuestClaims(claims)) return null;

  const { data: profile } = await supabase
    .from("profiles")
    .select("id, email, name, avatar_url, team, is_admin, is_active")
    .eq("id", claims.sub)
    .single();
  if (!profile) return null;
  return profile;
});

/** Same as getCurrentUser, but sends signed-out visitors to /login. */
export async function requireUser(): Promise<CurrentUser> {
  const user = await getCurrentUser();
  // Demo: a guest wiped by the nightly reset simply gets a new guest account.
  if (!user) redirect(DEMO_MODE ? "/auth/guest?fresh=1" : "/login");
  if (!user.is_active) redirect("/auth/denied?why=deactivated");
  return user;
}

export async function requireAdmin(): Promise<CurrentUser> {
  const user = await requireUser();
  if (!user.is_admin) redirect("/");
  return user;
}
