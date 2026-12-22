import type { Metadata } from "next";
import { RequestBoard, type RequestRow } from "@/components/requests/request-board";
import { requireUser } from "@/lib/auth";
import { createClient } from "@/lib/supabase/server";

export const metadata: Metadata = { title: "Wishlist" };

export default async function RequestsPage({ searchParams }: PageProps<"/requests">) {
  const user = await requireUser();
  const { new: draft } = await searchParams;
  const supabase = await createClient();
  const [{ data: requests }, { data: votes }] = await Promise.all([
    supabase
      .from("requests")
      .select(
        "id, title, description, status, created_at, claimed_at, requested_by, claimed_by, requester:profiles!requests_requested_by_fkey(id, name, avatar_url), claimer:profiles!requests_claimed_by_fkey(id, name, avatar_url), tool:tools(slug, name)",
      )
      .order("created_at", { ascending: false }),
    supabase.from("request_votes").select("request_id, user_id"),
  ]);

  const rows: RequestRow[] = (requests ?? []).map((r) => {
    const v = (votes ?? []).filter((x) => x.request_id === r.id);
    return { ...r, votes: v.length, voted: v.some((x) => x.user_id === user.id) } as RequestRow;
  });

  return (
    <div className="space-y-8">
      <div>
        <h1 className="font-heading text-4xl font-extrabold tracking-tight">
          The <span className="highlight">wishlist</span>
        </h1>
        <p className="mt-2 text-muted-foreground">
          “I wish we had a tool for…” Post it, upvote the ones you'd use, or claim one and build it.
        </p>
      </div>
      <RequestBoard rows={rows} viewerId={user.id} viewerIsAdmin={user.is_admin} draft={typeof draft === "string" ? draft : ""} />
    </div>
  );
}
