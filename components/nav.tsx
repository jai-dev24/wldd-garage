import Link from "next/link";
import { Bell, Plus } from "lucide-react";
import type { CurrentUser } from "@/lib/auth";
import { Logo } from "@/components/logo";
import { UserMenu } from "@/components/user-menu";

export function Nav({ user, unread }: { user: CurrentUser; unread: number }) {
  return (
    <header className="sticky top-0 z-40 border-b-2 border-foreground bg-background/90 backdrop-blur">
      <div className="mx-auto flex h-16 max-w-6xl items-center gap-4 px-4">
        <Link href="/" className="flex items-center gap-2 font-heading text-xl font-extrabold tracking-tight">
          <Logo className="size-9" />
          <span>
            WLDD <span className="highlight">Garage</span>
          </span>
        </Link>
        <nav className="ml-2 hidden items-center gap-1 text-sm font-medium sm:flex">
          <Link href="/" className="rounded-lg px-3 py-1.5 hover:bg-muted">
            Tools
          </Link>
          <Link href="/me" className="rounded-lg px-3 py-1.5 hover:bg-muted">
            My Garage
          </Link>
          <Link href="/requests" className="rounded-lg px-3 py-1.5 hover:bg-muted">
            Wishlist
          </Link>
          <Link href="/people" className="rounded-lg px-3 py-1.5 hover:bg-muted">
            Builders
          </Link>
          {user.is_admin && (
            <Link href="/admin" className="rounded-lg px-3 py-1.5 hover:bg-muted">
              Admin
            </Link>
          )}
        </nav>
        <div className="ml-auto flex items-center gap-3">
          <Link
            href="/submit"
            className="inline-flex h-9 items-center gap-1.5 rounded-xl border-2 border-foreground bg-shed px-3 text-sm font-semibold text-shed-foreground shadow-chunky-sm transition-transform hover:-translate-y-0.5"
          >
            <Plus className="size-4" /> <span className="hidden sm:inline">Submit a tool</span>
            <span className="sm:hidden">Submit</span>
          </Link>
          <Link
            href="/inbox"
            aria-label={unread ? `Inbox, ${unread} unread` : "Inbox"}
            className="relative inline-flex size-9 items-center justify-center rounded-full border-2 border-transparent hover:border-foreground hover:bg-muted"
          >
            <Bell className="size-5" />
            {unread > 0 && (
              <span className="absolute -top-1 -right-1 flex h-5 min-w-5 items-center justify-center rounded-full border-2 border-background bg-destructive px-1 text-[10px] font-bold text-white">
                {unread > 99 ? "99+" : unread}
              </span>
            )}
          </Link>
          <UserMenu user={user} />
        </div>
      </div>
    </header>
  );
}
