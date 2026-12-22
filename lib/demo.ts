/**
 * Public demo mode (NEXT_PUBLIC_DEMO_MODE=true): no company login. Every visitor gets a
 * Supabase anonymous "guest" account on a separate demo database with made-up data.
 * Never turn this on for the real company deployment.
 */
export const DEMO_MODE = process.env.NEXT_PUBLIC_DEMO_MODE === "true";

/** Is this signed-in token allowed in? Company accounts always; guests only in demo mode. */
export function isGuestClaims(claims: Record<string, unknown> | undefined | null): boolean {
  return DEMO_MODE && claims?.is_anonymous === true;
}
