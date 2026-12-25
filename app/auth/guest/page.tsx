import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { GuestEntry } from "@/components/guest-entry";
import { DEMO_MODE } from "@/lib/demo";
import { safeNext } from "@/lib/safe-next";

export const metadata: Metadata = {
  title: "Public demo",
  description: "Try WLDD Garage, an internal Product Hunt for the tools a company builds itself. No login, made-up data.",
};

/**
 * Demo only: signs the visitor in as a guest from their own browser, so Supabase's
 * per-IP limit on guest sign-ins counts each visitor separately (not our server's IP).
 */
export default async function GuestPage({
  searchParams,
}: {
  searchParams: Promise<Record<string, string | string[] | undefined>>;
}) {
  if (!DEMO_MODE) redirect("/login");
  const { next, fresh } = await searchParams;
  return <GuestEntry next={safeNext(typeof next === "string" ? next : null)} fresh={fresh === "1"} />;
}
