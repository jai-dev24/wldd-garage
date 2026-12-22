import Link from "next/link";
import { ALLOWED_EMAIL_DOMAIN } from "@/lib/constants";

export default async function DeniedPage({ searchParams }: PageProps<"/auth/denied">) {
  const { reason, why } = await searchParams;
  if (why === "deactivated") {
    return (
      <main className="flex flex-1 items-center justify-center p-6">
        <div className="card-pop w-full max-w-md p-8 text-center hover:translate-0">
          <div className="mb-4 text-5xl">🔒</div>
          <h1 className="font-heading text-3xl font-extrabold">Your access is switched off</h1>
          <p className="mt-3 text-muted-foreground">
            An admin has deactivated your WLDD Garage account. If you think that's a mistake, ask one of the admins.
          </p>
          <form action="/auth/signout" method="post">
            <button className="mt-6 inline-block rounded-xl border-2 border-foreground bg-shed px-5 py-2.5 font-semibold text-shed-foreground shadow-chunky-sm">
              Sign out
            </button>
          </form>
        </div>
      </main>
    );
  }
  return (
    <main className="flex flex-1 items-center justify-center p-6">
      <div className="card-pop w-full max-w-md p-8 text-center hover:translate-0">
        <div className="mb-4 text-5xl">🚪🙅</div>
        <h1 className="font-heading text-3xl font-extrabold">Staff only, sorry</h1>
        <p className="mt-3 text-muted-foreground">
          WLDD Garage is for <span className="font-semibold text-foreground">@{ALLOWED_EMAIL_DOMAIN}</span> accounts. Try
          again with your work Google account.
        </p>
        {typeof reason === "string" && reason && (
          <p className="mt-3 rounded-lg bg-muted p-2 text-xs text-muted-foreground">{reason}</p>
        )}
        <Link
          href="/login"
          className="mt-6 inline-block rounded-xl border-2 border-foreground bg-shed px-5 py-2.5 font-semibold text-shed-foreground shadow-chunky-sm"
        >
          Back to sign in
        </Link>
      </div>
    </main>
  );
}
