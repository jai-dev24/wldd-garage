import { Nav } from "@/components/nav";
import { DEMO_MODE } from "@/lib/demo";
import { requireUser } from "@/lib/auth";
import { getUnreadCount } from "@/lib/notifications";

export default async function AppLayout({ children }: LayoutProps<"/">) {
  const user = await requireUser();
  const unread = await getUnreadCount(user.id);
  return (
    <>
      {DEMO_MODE && (
        <div className="border-b-2 border-foreground bg-[#ff7ab6] px-4 py-2 text-center text-sm font-medium text-black">
          🧪 Public demo with made-up people and tools. You're browsing as a guest; play around, it all resets every night.
        </div>
      )}
      <Nav user={user} unread={unread} />
      <main className="mx-auto w-full max-w-6xl flex-1 px-4 py-8">{children}</main>
      <footer className="border-t border-border py-6 text-center text-xs text-muted-foreground">
        WLDD Garage · built at WLDD, for WLDD · <a className="underline" href="/requests">wish for a tool</a>
      </footer>
    </>
  );
}
