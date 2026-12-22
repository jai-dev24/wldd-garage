import { NextResponse, type NextRequest } from "next/server";
import { createClient } from "@/lib/supabase/server";
import { DEMO_MODE } from "@/lib/demo";
import { safeNext } from "@/lib/safe-next";

/** Demo only: give the visitor a guest account and send them on. */
export async function GET(request: NextRequest) {
  const { origin, searchParams } = request.nextUrl;
  if (!DEMO_MODE) return NextResponse.redirect(`${origin}/login`);

  const next = safeNext(searchParams.get("next"));
  const supabase = await createClient();
  const { data } = await supabase.auth.getClaims();
  let signedIn = Boolean(data?.claims?.sub);
  if (signedIn && searchParams.get("fresh")) {
    await supabase.auth.signOut();
    signedIn = false;
  }
  if (!signedIn) {
    const { error } = await supabase.auth.signInAnonymously();
    if (error) {
      return NextResponse.redirect(`${origin}/auth/denied?reason=${encodeURIComponent("Demo is busy, try again in a minute: " + error.message)}`);
    }
  }
  return NextResponse.redirect(`${origin}${next}`);
}
