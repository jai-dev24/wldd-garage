import { z } from "zod";
import { CATEGORIES, MAX_EMBED_BYTES, STATUSES, TOOL_TYPES, WORKFLOW_KINDS } from "@/lib/constants";
import { guideFilesSchema } from "@/lib/guide";

const blankToNull = (max: number) =>
  z
    .string()
    .trim()
    .max(max)
    .nullish()
    .transform((s) => (s ? s : null));

const optionalUrl = z
  .string()
  .trim()
  .nullish()
  .transform((s) => (s ? s : null))
  .refine((s) => s === null || /^https?:\/\/[^\s]+$/i.test(s), "Must start with http:// or https://");

const optionalRepoUrl = z
  .string()
  .trim()
  .nullish()
  .transform((s) => (s ? s.replace(/\.git$/, "").replace(/\/+$/, "") : null))
  .refine((s) => s === null || /^https:\/\/github\.com\/[^/\s]+\/[^/\s]+$/.test(s), "Use a https://github.com/owner/repo URL");

const stringList = (maxItems: number, maxLen: number) =>
  z
    .array(z.string().trim().toLowerCase().max(maxLen))
    .max(maxItems)
    .default([])
    .transform((a) => [...new Set(a.filter(Boolean))]);

export const toolInputSchema = z
  .object({
    name: z.string().trim().min(1, "Give it a name").max(80),
    slug: z
      .string()
      .trim()
      .toLowerCase()
      .regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, "Lowercase letters, numbers and dashes only")
      .min(2)
      .max(60),
    tagline: z.string().trim().max(140).default(""),
    description: z.string().max(20000).default(""),
    type: z.enum(TOOL_TYPES),
    category: z.enum(CATEGORIES),
    tags: stringList(12, 30),
    status: z.enum(STATUSES),
    live_url: optionalUrl,
    repo_url: optionalRepoUrl,
    demo_video_url: optionalUrl,
    embed_html: z
      .string()
      .nullish()
      .transform((s) => (s && s.trim() ? s : null))
      .refine((s) => s === null || new TextEncoder().encode(s).length <= MAX_EMBED_BYTES, "Embed is over 500 KB"),
    flow_text: blankToNull(100000),
    flow_file_path: blankToNull(500),
    workflow_kind: z.enum(WORKFLOW_KINDS).nullish().transform((v) => v ?? null),
    setup_steps: blankToNull(20000),
    guide_files: guideFilesSchema,
    access_notes: blankToNull(2000),
    useful_for: z.array(z.string().trim().max(40)).max(12).default([]),
    problem_solved: blankToNull(2000),
    readme_cache: z.string().max(200000).nullish().transform((s) => s ?? null),
    repo_stars: z.number().int().nonnegative().nullish().transform((n) => n ?? null),
    last_commit_at: z.string().nullish().transform((s) => s ?? null),
    acknowledge_secrets: z.boolean().default(false),
  })
  .superRefine((v, ctx) => {
    if (v.status !== "live") return;
    const need = (path: keyof typeof v, message: string) => ctx.addIssue({ code: "custom", path: [path], message });
    if (v.type === "hosted" && !v.live_url) need("live_url", "Live tools need a URL");
    if (v.type === "embeddable" && !v.embed_html) need("embed_html", "Live embeddable tools need their HTML");
    if (v.type === "code" && !v.repo_url) need("repo_url", "Live code tools need a repo");
    if (v.type === "ai_workflow" && !v.flow_text && !v.flow_file_path)
      need("flow_text", "Paste the prompt / flow or upload a file");
  });

export type ToolInput = z.input<typeof toolInputSchema>;
export type ToolData = z.output<typeof toolInputSchema>;

export const requestInputSchema = z.object({
  title: z.string().trim().min(3, "A few more words please").max(140),
  description: z.string().trim().max(5000).default(""),
});

export const profileInputSchema = z.object({
  name: z.string().trim().min(1).max(80),
  team: blankToNull(60),
  role: blankToNull(80),
  bio: blankToNull(1000),
  slack_handle: blankToNull(60),
});

export const commentInputSchema = z.object({
  tool_id: z.uuid(),
  body: z.string().trim().min(1).max(5000),
  parent_id: z.uuid().nullish().transform((v) => v ?? null),
});

export function firstError(err: z.ZodError): string {
  const issue = err.issues[0];
  if (!issue) return "Something's off with the form";
  const field = issue.path.join(".");
  return field ? `${field.replace(/_/g, " ")}: ${issue.message}` : issue.message;
}
