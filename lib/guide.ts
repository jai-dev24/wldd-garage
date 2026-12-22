import { z } from "zod";

/** Setup guide attachments stored in tools.guide_files (see migration 0010). */

export const GUIDE_MAX_ITEMS = 12;
export const GUIDE_MAX_BYTES = 25 * 1024 * 1024;

/** What the file picker accepts. Keep in sync with the "guides" bucket's allowed_mime_types. */
export const GUIDE_ACCEPT = [
  ".pdf",
  ".doc,.docx",
  ".ppt,.pptx",
  ".xls,.xlsx",
  ".txt,.md,.csv",
  "audio/*",
  "video/*",
  "image/*",
].join(",");

const storagePath = z
  .string()
  .regex(/^[0-9a-f-]{36}\/[0-9a-f-]{36}-[A-Za-z0-9._-]{1,120}$/, "Bad file path");

export const guideItemSchema = z.discriminatedUnion("kind", [
  z.object({
    kind: z.literal("file"),
    path: storagePath,
    name: z.string().trim().min(1).max(160),
    mime: z.string().trim().max(120).default("application/octet-stream"),
    size: z.number().int().nonnegative().max(GUIDE_MAX_BYTES),
    label: z.string().trim().max(120).default(""),
  }),
  z.object({
    kind: z.literal("link"),
    url: z
      .string()
      .trim()
      .regex(/^https?:\/\/[^\s]+$/i, "Links must start with http:// or https://")
      .max(2000),
    label: z.string().trim().max(120).default(""),
  }),
]);

export const guideFilesSchema = z.array(guideItemSchema).max(GUIDE_MAX_ITEMS).default([]);

export type GuideItem = z.output<typeof guideItemSchema>;

export type GuideKind = "pdf" | "audio" | "video" | "image" | "doc" | "slides" | "sheet" | "text" | "link" | "file";

export function guideKind(item: GuideItem): GuideKind {
  if (item.kind === "link") return "link";
  const m = item.mime.toLowerCase();
  const n = item.name.toLowerCase();
  if (m === "application/pdf" || n.endsWith(".pdf")) return "pdf";
  if (m.startsWith("audio/")) return "audio";
  if (m.startsWith("video/")) return "video";
  if (m.startsWith("image/")) return "image";
  if (/word|\.docx?$/.test(m + n)) return "doc";
  if (/powerpoint|presentation|\.pptx?$/.test(m + n)) return "slides";
  if (/excel|spreadsheet|\.xlsx?$|\.csv$/.test(m + n)) return "sheet";
  if (m.startsWith("text/")) return "text";
  return "file";
}

export const GUIDE_EMOJI: Record<GuideKind, string> = {
  pdf: "📕",
  audio: "🎙️",
  video: "🎬",
  image: "🖼️",
  doc: "📄",
  slides: "📊",
  sheet: "📈",
  text: "📝",
  link: "🔗",
  file: "📎",
};

/** Parse whatever is in the DB defensively: bad items are dropped, never rendered. */
export function parseGuideFiles(raw: unknown): GuideItem[] {
  if (!Array.isArray(raw)) return [];
  return raw.flatMap((r) => {
    const p = guideItemSchema.safeParse(r);
    return p.success ? [p.data] : [];
  });
}

export function formatBytes(n: number) {
  if (n < 1024) return `${n} B`;
  if (n < 1024 * 1024) return `${Math.round(n / 1024)} KB`;
  return `${(n / 1024 / 1024).toFixed(1)} MB`;
}

export function hostOf(url: string) {
  try {
    return new URL(url).hostname.replace(/^www\./, "");
  } catch {
    return url;
  }
}
