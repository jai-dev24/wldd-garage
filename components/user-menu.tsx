"use client";

import Link from "next/link";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuGroup,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import { UserAvatar } from "@/components/user-avatar";
import type { CurrentUser } from "@/lib/auth";

export function UserMenu({ user }: { user: CurrentUser }) {
  return (
    <DropdownMenu>
      <DropdownMenuTrigger className="rounded-full outline-none focus-visible:ring-3 focus-visible:ring-shed" aria-label="Your account">
        <UserAvatar name={user.name} src={user.avatar_url} className="size-9" />
      </DropdownMenuTrigger>
      <DropdownMenuContent align="end" className="w-56">
        <DropdownMenuGroup>
          <DropdownMenuLabel>
            <div className="font-semibold text-foreground">{user.name}</div>
            <div className="truncate text-xs font-normal">{user.email}</div>
          </DropdownMenuLabel>
        </DropdownMenuGroup>
        <DropdownMenuSeparator />
        <DropdownMenuItem render={<Link href="/me" />}>My Garage</DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/inbox" />}>Inbox</DropdownMenuItem>
        <DropdownMenuItem render={<Link href={`/people/${user.id}`} />}>My public profile</DropdownMenuItem>
        <DropdownMenuItem render={<Link href="/people/me/edit" />}>Edit profile</DropdownMenuItem>
        <DropdownMenuItem className="sm:hidden" render={<Link href="/requests" />}>Wishlist</DropdownMenuItem>
        <DropdownMenuItem className="sm:hidden" render={<Link href="/people" />}>Builders</DropdownMenuItem>
        {user.is_admin && <DropdownMenuItem render={<Link href="/admin" />}>Admin</DropdownMenuItem>}
        <DropdownMenuSeparator />
        <form action="/auth/signout" method="post">
          <DropdownMenuItem nativeButton render={<button type="submit" className="w-full" />}>
            Sign out
          </DropdownMenuItem>
        </form>
      </DropdownMenuContent>
    </DropdownMenu>
  );
}
