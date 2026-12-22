import type { Metadata } from "next";
import { ProfileForm } from "@/components/profile-form";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Edit profile" };

export default async function EditProfilePage() {
  const user = await requireUser();
  const supabase = await createClient();
  const { data: p } = await supabase
    .from("profiles")
    .select("name, team, role, bio, slack_handle")
    .eq("id", user.id)
    .single();
  return (
    <div className="mx-auto max-w-xl space-y-6">
      <h1 className="font-heading text-4xl font-extrabold tracking-tight">Your profile</h1>
      <ProfileForm userId={user.id} initial={p ?? { name: user.name, team: null, role: null, bio: null, slack_handle: null }} />
    </div>
  );
}
