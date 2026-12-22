import { Avatar, AvatarFallback, AvatarImage } from "@/components/ui/avatar";
import { cn } from "@/lib/utils";

export function initials(name: string | null | undefined) {
  return (name ?? "?")
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((p) => p[0]?.toUpperCase())
    .join("");
}

export function UserAvatar({
  name,
  src,
  className,
}: {
  name: string | null | undefined;
  src?: string | null;
  className?: string;
}) {
  return (
    <Avatar className={cn("border-2 border-foreground", className)}>
      {src ? <AvatarImage src={src} alt={name ?? ""} referrerPolicy="no-referrer" /> : null}
      <AvatarFallback className="bg-shed text-xs font-bold text-shed-foreground">{initials(name)}</AvatarFallback>
    </Avatar>
  );
}
