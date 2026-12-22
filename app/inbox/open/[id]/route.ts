import { NextResponse, type NextRequest } from "next/server";
import { getCurrentUser } from "@/lib/auth";
import { hrefFor, type InboxItem } from "@/lib/notifications";
import { createClient } from "@/lib/supabase/server";

/**
 * Opening a notification: mark it read, then go to what it's about.
 * Linked with a plain <a> (not <Link>) so prefetching never marks things read.
 */
export async function GET(request: NextRequest, ctx: { params: Promise<{ id: string }> }) {
  const { id } = await ctx.params;
  const user = await getCurrentUser();
  if (!user) return NextResponse.redirect(new URL("/login", request.url));

  const supabase = await createClient();
  const { data } = await supabase
    .from("notifications")
    .update({ read_at: new Date().toISOString() })
    .eq("id", Number(id))
    .eq("recipient_id", user.id)
    .select("id, kind, tool:tools(slug, name)")
    .maybeSingle();

  const target = data ? hrefFor(data as unknown as InboxItem) : "/inbox";
  return NextResponse.redirect(new URL(target, request.url), { status: 303 });
}
