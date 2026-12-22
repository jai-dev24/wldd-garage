import { Download, ExternalLink } from "lucide-react";
import { Markdown } from "@/components/markdown";
import { TrackedLink } from "@/components/tool/track";
import { formatBytes, GUIDE_EMOJI, hostOf } from "@/lib/guide";
import type { SignedGuideItem } from "@/lib/queries";

/** The "Setup guide" card on a tool page: written steps plus PDFs, docs, voice notes, videos and links. */
export function SetupGuide({ toolId, steps, items }: { toolId: string; steps: string | null; items: SignedGuideItem[] }) {
  if (!steps && !items.length) return null;
  const media = items.filter((i) => i.href && (i.viewKind === "audio" || i.viewKind === "video"));
  const pdfs = items.filter((i) => i.href && i.viewKind === "pdf");
  const images = items.filter((i) => i.href && i.viewKind === "image");
  const rest = items.filter((i) => !media.includes(i) && !pdfs.includes(i) && !images.includes(i));

  return (
    <div className="space-y-5 rounded-2xl border-2 border-foreground bg-card p-5 shadow-chunky-sm">
      <h3 className="font-heading text-xl font-bold">📘 Setup guide</h3>

      {steps && <Markdown>{steps}</Markdown>}

      {media.map((it) => (
        <figure key={key(it)} className="space-y-2 rounded-xl border-2 border-border bg-background p-3">
          <figcaption className="flex items-center gap-2 text-sm font-semibold">
            <span aria-hidden>{GUIDE_EMOJI[it.viewKind]}</span>
            {title(it)}
          </figcaption>
          {it.viewKind === "audio" ? (
            <audio controls preload="metadata" src={it.href!} className="w-full">
              <a href={it.href!}>Download the voice note</a>
            </audio>
          ) : (
            <video controls preload="metadata" src={it.href!} className="max-h-[420px] w-full rounded-lg bg-black" />
          )}
        </figure>
      ))}

      {pdfs.map((it, i) => (
        <details key={key(it)} open={i === 0} className="group overflow-hidden rounded-xl border-2 border-border bg-background">
          <summary className="flex cursor-pointer list-none items-center gap-2 px-3 py-2 text-sm font-semibold">
            <span aria-hidden>{GUIDE_EMOJI.pdf}</span>
            <span className="min-w-0 flex-1 truncate">{title(it)}</span>
            <span className="text-xs font-normal text-muted-foreground group-open:hidden">Show</span>
            <TrackedLink toolId={toolId} href={it.href!} className="inline-flex items-center gap-1 text-xs font-normal underline">
              Open <ExternalLink className="size-3" />
            </TrackedLink>
          </summary>
          <iframe src={it.href!} title={title(it)} className="h-[560px] w-full border-t-2 border-border bg-white" />
        </details>
      ))}

      {images.length > 0 && (
        <div className="grid gap-3 sm:grid-cols-2">
          {images.map((it) => (
            <a key={key(it)} href={it.href!} target="_blank" rel="noopener noreferrer" className="group space-y-1">
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={it.href!} alt={title(it)} className="rounded-lg border-2 border-border group-hover:border-foreground" />
              <span className="text-xs text-muted-foreground">{title(it)}</span>
            </a>
          ))}
        </div>
      )}

      {rest.length > 0 && (
        <ul className="grid gap-2 sm:grid-cols-2">
          {rest.map((it) => (
            <li key={key(it)}>
              {it.href ? (
                <TrackedLink
                  toolId={toolId}
                  href={it.href}
                  className="flex items-center gap-3 rounded-xl border-2 border-border bg-background px-3 py-2.5 transition-colors hover:border-foreground hover:bg-shed/30"
                >
                  <Row it={it} />
                </TrackedLink>
              ) : (
                <div className="flex items-center gap-3 rounded-xl border-2 border-dashed border-border px-3 py-2.5 opacity-60">
                  <Row it={it} />
                </div>
              )}
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}

function Row({ it }: { it: SignedGuideItem }) {
  return (
    <>
      <span className="text-2xl" aria-hidden>
        {GUIDE_EMOJI[it.viewKind]}
      </span>
      <span className="min-w-0 flex-1">
        <span className="block truncate text-sm font-semibold">{title(it)}</span>
        <span className="block truncate text-xs text-muted-foreground">
          {it.kind === "link" ? hostOf(it.url) : it.href ? `${it.name} · ${formatBytes(it.size)}` : "File missing"}
        </span>
      </span>
      {it.kind === "link" ? <ExternalLink className="size-4 shrink-0" /> : <Download className="size-4 shrink-0" />}
    </>
  );
}

function title(it: SignedGuideItem) {
  return it.label || (it.kind === "file" ? it.name : hostOf(it.url));
}

function key(it: SignedGuideItem) {
  return it.kind === "file" ? it.path : it.url;
}
