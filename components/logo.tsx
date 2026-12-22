import { cn } from "@/lib/utils";

/** WLDD Garage mark: a garage with someone peeking out from under the door. Keep in sync with app/icon.svg. */
export function Logo({ className, title = "WLDD Garage" }: { className?: string; title?: string }) {
  return (
    <svg viewBox="0 0 64 64" role="img" aria-label={title} className={cn("size-9 shrink-0", className)}>
      <rect x="2.5" y="2.5" width="59" height="59" rx="15" fill="var(--shed)" stroke="var(--foreground)" strokeWidth="3" />
      <path d="M9 27 L32 12 L55 27 V53 H9 Z" fill="#fff" stroke="var(--foreground)" strokeWidth="3" strokeLinejoin="round" />
      <rect x="16" y="30" width="32" height="23" fill="var(--foreground)" />
      <circle cx="27" cy="47" r="3.6" fill="#fff" />
      <circle cx="37" cy="47" r="3.6" fill="#fff" />
      <circle cx="28" cy="47.6" r="1.6" fill="var(--foreground)" />
      <circle cx="38" cy="47.6" r="1.6" fill="var(--foreground)" />
      <rect x="16" y="30" width="32" height="12" fill="var(--shed)" stroke="var(--foreground)" strokeWidth="3" />
      <path d="M16 34 H48 M16 38 H48" stroke="var(--foreground)" strokeWidth="1.6" />
    </svg>
  );
}
