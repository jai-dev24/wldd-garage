"use client";

import { useMemo, useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { AlertTriangle, GitBranch as Github, ImagePlus, Loader2, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { EmbedFrame } from "@/components/tool/embed-frame";
import { GuideEditor } from "@/components/guide-editor";
import { previewRepo, saveTool } from "@/lib/actions/tools";
import {
  CATEGORIES,
  CATEGORY_EMOJI,
  MAX_EMBED_BYTES,
  STATUS_LABEL,
  STATUSES,
  TEAMS,
  TOOL_TYPES,
  TYPE_HELP,
  TYPE_LABEL,
  WORKFLOW_KINDS,
  WORKFLOW_LABEL,
  type ToolType,
} from "@/lib/constants";
import type { GuideItem } from "@/lib/guide";
import type { SecretFinding } from "@/lib/secret-scan";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import type { ToolInput } from "@/lib/validators";
import { DEMO_MODE } from "@/lib/demo";

type FormState = Required<Omit<ToolInput, "acknowledge_secrets" | "guide_files">> & {
  screenshot_paths: string[];
  guide_files: GuideItem[];
};

const EMPTY: FormState = {
  name: "",
  slug: "",
  tagline: "",
  description: "",
  type: "hosted",
  category: "Content",
  tags: [],
  status: "building",
  live_url: "",
  repo_url: "",
  demo_video_url: "",
  embed_html: "",
  flow_text: "",
  flow_file_path: "",
  workflow_kind: null,
  setup_steps: "",
  guide_files: [],
  access_notes: "",
  useful_for: [],
  problem_solved: "",
  readme_cache: null,
  repo_stars: null,
  last_commit_at: null,
  screenshot_paths: [],
};

const TYPE_EMOJI: Record<ToolType, string> = { hosted: "🌐", embeddable: "🧩", code: "💾", ai_workflow: "🤖" };

function slugify(s: string) {
  return s.toLowerCase().replace(/[^a-z0-9]+/g, "-").replace(/^-+|-+$/g, "").slice(0, 60).replace(/-+$/, "");
}

export function ToolForm({
  userId,
  toolId,
  initial,
}: {
  userId: string;
  toolId?: string;
  initial?: Partial<FormState>;
}) {
  const router = useRouter();
  const [f, setF] = useState<FormState>({ ...EMPTY, ...stripNulls(initial) });
  const [slugTouched, setSlugTouched] = useState(Boolean(toolId));
  const [ghUrl, setGhUrl] = useState(initial?.repo_url ?? "");
  const [fetching, startFetch] = useTransition();
  const [saving, startSave] = useTransition();
  const [secrets, setSecrets] = useState<SecretFinding[] | null>(null);
  const [ack, setAck] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [uploading, setUploading] = useState(false);
  const [showEmbedPreview, setShowEmbedPreview] = useState(false);

  const set = <K extends keyof FormState>(k: K, v: FormState[K]) => setF((s) => ({ ...s, [k]: v }));
  const tagsText = useMemo(() => f.tags.join(", "), [f.tags]);

  function fetchFromGitHub() {
    if (!ghUrl.trim()) return;
    startFetch(async () => {
      const res = await previewRepo(ghUrl);
      if (!res.ok) return void toast.error(res.error);
      const d = res.data;
      setF((s) => ({
        ...s,
        repo_url: d.repoUrl,
        name: s.name || d.name,
        slug: slugTouched && s.slug ? s.slug : d.suggestedSlug,
        tagline: s.tagline || (d.description ?? "").slice(0, 140),
        tags: s.tags.length ? s.tags : d.topics,
        live_url: s.live_url || d.homepage || "",
        type: s.type === "hosted" && !d.homepage && !s.live_url ? "code" : s.type,
        readme_cache: d.readme,
        repo_stars: d.stars,
        last_commit_at: d.lastCommitAt,
      }));
      toast.success(`Pulled ${d.name} from GitHub${d.readme ? " (README included)" : ""}`);
    });
  }

  async function upload(bucket: "flows" | "screenshots", file: File) {
    const supabase = createClient();
    const safe = file.name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-80);
    const path = `${userId}/${crypto.randomUUID()}-${safe}`;
    const { error } = await supabase.storage.from(bucket).upload(path, file, { upsert: false });
    if (error) throw error;
    return path;
  }

  async function onFlowFile(file: File | undefined) {
    if (!file) return;
    if (file.size > 2 * 1024 * 1024) return void toast.error("Max 2 MB");
    setUploading(true);
    try {
      const path = await upload("flows", file);
      set("flow_file_path", path);
      // Small text files are also inlined so people can read them on the page.
      if (file.size < 100_000 && /\.(md|txt|json|ya?ml)$/i.test(file.name) && !f.flow_text) {
        set("flow_text", await file.text());
      }
      toast.success("Flow file uploaded");
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  async function onEmbedFile(file: File | undefined) {
    if (!file) return;
    if (file.size > MAX_EMBED_BYTES) return void toast.error("Embeds must be under 500 KB");
    set("embed_html", await file.text());
  }

  async function onScreenshots(files: FileList | null) {
    if (!files?.length) return;
    setUploading(true);
    try {
      const paths: string[] = [];
      for (const file of Array.from(files).slice(0, 6)) {
        if (file.size > 5 * 1024 * 1024) {
          toast.error(`${file.name} is over 5 MB`);
          continue;
        }
        paths.push(await upload("screenshots", file));
      }
      set("screenshot_paths", [...f.screenshot_paths, ...paths].slice(0, 6));
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      setUploading(false);
    }
  }

  function submit(e: React.FormEvent) {
    e.preventDefault();
    setError(null);
    startSave(async () => {
      const { screenshot_paths, ...rest } = f;
      const payload: ToolInput = { ...rest, acknowledge_secrets: ack };
      const res = await saveTool(payload, toolId);
      if (!res.ok) {
        setError(res.error);
        if (res.secrets) setSecrets(res.secrets);
        window.scrollTo({ top: 0, behavior: "smooth" });
        return;
      }
      // Screenshots are saved in a second step so the main save stays simple.
      if (screenshot_paths.length || toolId) {
        const supabase = createClient();
        await supabase.from("tools").update({ screenshot_paths }).eq("slug", res.slug);
      }
      toast.success(toolId ? "Saved" : "Your tool is in the garage 🔧");
      router.push(`/tools/${res.slug}`);
      router.refresh();
    });
  }

  return (
    <form onSubmit={submit} className="space-y-10">
      {(error || secrets) && (
        <div className="space-y-3 rounded-2xl border-2 border-destructive bg-destructive/10 p-4">
          {error && (
            <p className="flex items-start gap-2 font-medium">
              <AlertTriangle className="mt-0.5 size-4 shrink-0" /> {error}
            </p>
          )}
          {secrets && secrets.length > 0 && (
            <>
              <ul className="space-y-1 text-sm">
                {secrets.map((s, i) => (
                  <li key={i} className="font-mono text-xs">
                    <span className="font-sans font-semibold">{s.field}</span> line {s.line}: {s.kind} ({s.preview})
                  </li>
                ))}
              </ul>
              <p className="text-sm">
                Keys don't belong here: everyone at WLDD can read this page. Put them in env vars and describe them
                in <em>Access notes</em> instead. If it's on GitHub, rotate the key.
              </p>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input type="checkbox" checked={ack} onChange={(e) => setAck(e.target.checked)} className="size-4 accent-black" />
                I've checked: these are fake, public, or already rotated. Save anyway.
              </label>
            </>
          )}
        </div>
      )}

      {/* GitHub import */}
      <Section title="Start from GitHub" hint="Optional. Paste a repo and we'll fill in the name, description, tags and README.">
        <div className="flex gap-2">
          <div className="relative flex-1">
            <Github className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
            <Input
              value={ghUrl}
              onChange={(e) => setGhUrl(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === "Enter") {
                  e.preventDefault();
                  fetchFromGitHub();
                }
              }}
              placeholder="https://github.com/your-org/your-tool"
              className="h-11 bg-card pl-9"
            />
          </div>
          <Button type="button" onClick={fetchFromGitHub} disabled={fetching || !ghUrl.trim()} className="h-11 px-4">
            {fetching ? <Loader2 className="size-4 animate-spin" /> : "Fill it in"}
          </Button>
        </div>
        {f.readme_cache && (
          <p className="text-xs text-muted-foreground">
            ✅ README pulled ({Math.round(f.readme_cache.length / 1024)} KB)
            {f.repo_stars != null ? ` · ⭐ ${f.repo_stars}` : ""}. It shows on the tool page and re-syncs on save.
          </p>
        )}
      </Section>

      {/* Type */}
      <Section title="What kind of thing is it?">
        <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {TOOL_TYPES.map((t) => (
            <button
              key={t}
              type="button"
              onClick={() => set("type", t)}
              aria-pressed={f.type === t}
              className={cn(
                "rounded-2xl border-2 p-4 text-left transition-all",
                f.type === t ? "border-foreground bg-shed text-shed-foreground shadow-chunky" : "border-border bg-card hover:border-foreground",
              )}
            >
              <div className="text-2xl">{TYPE_EMOJI[t]}</div>
              <div className="mt-1 font-heading font-bold">{TYPE_LABEL[t]}</div>
              <div className="text-xs opacity-75">{TYPE_HELP[t]}</div>
            </button>
          ))}
        </div>
      </Section>

      {/* Basics */}
      <Section title="The basics">
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Name" required>
            <Input
              value={f.name}
              onChange={(e) => {
                const name = e.target.value;
                setF((s) => ({ ...s, name, slug: slugTouched ? s.slug : slugify(name) }));
              }}
              maxLength={80}
              required
              className="bg-card"
            />
          </Field>
          <Field label="URL" hint={`/tools/${f.slug || "…"}`}>
            <Input
              value={f.slug}
              onChange={(e) => {
                setSlugTouched(true);
                set("slug", e.target.value.toLowerCase().replace(/[^a-z0-9-]/g, "-"));
              }}
              maxLength={60}
              required
              className="bg-card font-mono text-sm"
            />
          </Field>
        </div>
        <Field label="Tagline" hint="One line. What does it do for me?">
          <Input value={f.tagline ?? ""} onChange={(e) => set("tagline", e.target.value)} maxLength={140} className="bg-card" />
        </Field>
        <div className="grid gap-4 sm:grid-cols-2">
          <Field label="Category">
            <select
              value={f.category}
              onChange={(e) => set("category", e.target.value as FormState["category"])}
              className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-sm"
            >
              {CATEGORIES.map((c) => (
                <option key={c} value={c}>
                  {CATEGORY_EMOJI[c]} {c}
                </option>
              ))}
            </select>
          </Field>
          <Field label="Tags" hint="Comma separated">
            <Input
              defaultValue={tagsText}
              key={tagsText}
              onBlur={(e) =>
                set(
                  "tags",
                  e.target.value
                    .split(",")
                    .map((t) => t.trim().toLowerCase().replace(/^#/, ""))
                    .filter(Boolean)
                    .slice(0, 12),
                )
              }
              placeholder="reels, captions, slack"
              className="bg-card"
            />
          </Field>
        </div>
        <Field label="Status">
          <div className="flex flex-wrap gap-2">
            {STATUSES.map((s) => (
              <button
                key={s}
                type="button"
                onClick={() => set("status", s)}
                aria-pressed={f.status === s}
                className={cn(
                  "rounded-full border-2 px-3 py-1 text-sm font-medium",
                  f.status === s ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground",
                )}
              >
                {STATUS_LABEL[s]}
              </button>
            ))}
          </div>
        </Field>
        <Field label="Description" hint="Markdown works.">
          <Textarea value={f.description ?? ""} onChange={(e) => set("description", e.target.value)} rows={5} className="bg-card" />
        </Field>
      </Section>

      {/* Type-specific */}
      <Section title={`${TYPE_EMOJI[f.type]} ${TYPE_LABEL[f.type]} details`}>
        {f.type === "hosted" && (
          <>
            <Field label="Live URL" required={f.status === "live"}>
              <Input type="url" value={f.live_url ?? ""} onChange={(e) => set("live_url", e.target.value)} placeholder="https://…" className="bg-card" />
            </Field>
            <Field label="Repo (optional)">
              <Input value={f.repo_url ?? ""} onChange={(e) => set("repo_url", e.target.value)} placeholder="https://github.com/…" className="bg-card" />
            </Field>
          </>
        )}

        {f.type === "code" && (
          <Field label="Repo" required={f.status === "live"}>
            <Input value={f.repo_url ?? ""} onChange={(e) => set("repo_url", e.target.value)} placeholder="https://github.com/…" className="bg-card" />
          </Field>
        )}

        {f.type === "embeddable" && (
          <>
            <Field
              label="Single-file HTML"
              required={f.status === "live"}
              hint="Inline your CSS and JS. It runs sandboxed: no access to anyone's login, cookies or our APIs."
            >
              <Textarea
                value={f.embed_html ?? ""}
                onChange={(e) => set("embed_html", e.target.value)}
                rows={10}
                placeholder="<!doctype html>…"
                className="bg-card font-mono text-xs"
              />
            </Field>
            <div className="flex flex-wrap items-center gap-2">
              <FileButton accept=".html,.htm,text/html" onFile={onEmbedFile} label="Load .html file" />
              {f.embed_html && (
                <Button type="button" variant="outline" size="sm" onClick={() => setShowEmbedPreview((v) => !v)}>
                  {showEmbedPreview ? "Hide preview" : "Preview it"}
                </Button>
              )}
              <span className="text-xs text-muted-foreground">
                {f.embed_html ? `${Math.round(new TextEncoder().encode(f.embed_html).length / 1024)} KB / 500 KB` : null}
              </span>
            </div>
            {showEmbedPreview && f.embed_html && <EmbedFrame toolId="preview" html={f.embed_html} title="Preview" />}
            <Field label="Repo (optional)">
              <Input value={f.repo_url ?? ""} onChange={(e) => set("repo_url", e.target.value)} placeholder="https://github.com/…" className="bg-card" />
            </Field>
          </>
        )}

        {f.type === "ai_workflow" && (
          <>
            <Field label="Kind">
              <div className="flex flex-wrap gap-2">
                {WORKFLOW_KINDS.map((k) => (
                  <button
                    key={k}
                    type="button"
                    onClick={() => set("workflow_kind", k)}
                    aria-pressed={f.workflow_kind === k}
                    className={cn(
                      "rounded-full border-2 px-3 py-1 text-sm font-medium",
                      f.workflow_kind === k ? "border-foreground bg-foreground text-background" : "border-border bg-card hover:border-foreground",
                    )}
                  >
                    {WORKFLOW_LABEL[k]}
                  </button>
                ))}
              </div>
            </Field>
            <Field label="Paste the skill / prompt / flow JSON" required={f.status === "live" && !f.flow_file_path}>
              <Textarea
                value={f.flow_text ?? ""}
                onChange={(e) => set("flow_text", e.target.value)}
                rows={10}
                className="bg-card font-mono text-xs"
              />
            </Field>
            <div className="flex flex-wrap items-center gap-3 text-sm">
              {!DEMO_MODE && <FileButton accept=".json,.md,.txt,.yaml,.yml,.zip,.skill" onFile={onFlowFile} label="…or upload a file" disabled={uploading} />}
              {f.flow_file_path && (
                <span className="flex items-center gap-1 text-xs text-muted-foreground">
                  📎 {f.flow_file_path.split("/").pop()?.replace(/^[0-9a-f-]{36}-/, "")}
                  <button type="button" onClick={() => set("flow_file_path", "")} aria-label="Remove file">
                    <X className="size-3.5" />
                  </button>
                </span>
              )}
            </div>
            <Field label="Repo (optional)">
              <Input value={f.repo_url ?? ""} onChange={(e) => set("repo_url", e.target.value)} placeholder="https://github.com/…" className="bg-card" />
            </Field>
          </>
        )}

        <Field label="Demo video" hint="Loom, Drive or YouTube link">
          <Input type="url" value={f.demo_video_url ?? ""} onChange={(e) => set("demo_video_url", e.target.value)} placeholder="https://…" className="bg-card" />
        </Field>
      </Section>

      {/* Setup guide */}
      <Section
        title="📘 Setup guide"
        hint="Help people get going without pinging you. Write the steps, then add whatever helps: a PDF, a doc, slides, a screen recording, or a quick voice note."
      >
        <Field label="Setup steps" hint="Markdown works. Numbered steps are easiest to follow.">
          <Textarea
            value={f.setup_steps ?? ""}
            onChange={(e) => set("setup_steps", e.target.value)}
            rows={5}
            placeholder={"1. Ask #builds for access to the Meta account\n2. Open the tool and paste your reel link\n3. …"}
            className="bg-card"
          />
        </Field>
        <Field label="Guides, docs and voice notes" hint="Files are private to WLDD. Anyone signed in can open them from the tool page.">
          <GuideEditor userId={userId} items={f.guide_files} onChange={(items) => set("guide_files", items)} onBusy={setUploading} />
        </Field>
        <Field label="Access notes" hint="Which accounts, keys or permissions people need, and who to ask. Never paste the keys themselves.">
          <Input value={f.access_notes ?? ""} onChange={(e) => set("access_notes", e.target.value)} maxLength={2000} className="bg-card" />
        </Field>
      </Section>

      {/* Context */}
      <Section title="Who's it for?">
        <Field label="Problem it solves">
          <Textarea value={f.problem_solved ?? ""} onChange={(e) => set("problem_solved", e.target.value)} rows={2} maxLength={2000} className="bg-card" />
        </Field>
        <Field label="Useful for">
          <div className="flex flex-wrap gap-2">
            {TEAMS.map((t) => {
              const on = f.useful_for.includes(t);
              return (
                <button
                  key={t}
                  type="button"
                  onClick={() => set("useful_for", on ? f.useful_for.filter((x) => x !== t) : [...f.useful_for, t])}
                  aria-pressed={on}
                  className={cn(
                    "rounded-full border-2 px-3 py-1 text-sm",
                    on ? "border-foreground bg-shed font-semibold text-shed-foreground" : "border-border bg-card hover:border-foreground",
                  )}
                >
                  {t}
                </button>
              );
            })}
          </div>
        </Field>
        <Field label="Screenshots" hint="Up to 6 images, 5 MB each">
          <div className="flex flex-wrap items-center gap-2">
            {f.screenshot_paths.map((p) => (
              <span key={p} className="flex items-center gap-1 rounded-lg bg-muted px-2 py-1 text-xs">
                🖼️ {p.split("/").pop()?.replace(/^[0-9a-f-]{36}-/, "")}
                <button type="button" onClick={() => set("screenshot_paths", f.screenshot_paths.filter((x) => x !== p))} aria-label="Remove screenshot">
                  <X className="size-3.5" />
                </button>
              </span>
            ))}
            {DEMO_MODE ? (
              <span className="text-sm text-muted-foreground">Uploads are off in the public demo.</span>
            ) : (
              <label className={cn("inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-dashed border-foreground/40 px-3 py-1.5 text-sm hover:bg-muted", uploading && "opacity-50")}>
                <ImagePlus className="size-4" /> Add images
                <input type="file" accept="image/*" multiple hidden disabled={uploading} onChange={(e) => onScreenshots(e.target.files)} />
              </label>
            )}
          </div>
        </Field>
      </Section>

      <div className="sticky bottom-4 z-10 flex items-center justify-end gap-3 rounded-2xl border-2 border-foreground bg-background/95 p-3 shadow-chunky backdrop-blur">
        <span className="mr-auto hidden text-sm text-muted-foreground sm:block">
          {toolId ? "Changes go live as soon as you save." : "Anyone at WLDD will be able to see this."}
        </span>
        <Button type="button" variant="ghost" onClick={() => router.back()}>
          Cancel
        </Button>
        <Button
          type="submit"
          disabled={saving || uploading}
          className="h-10 border-2 border-foreground bg-shed px-5 font-semibold text-shed-foreground hover:bg-shed/80"
        >
          {saving ? <Loader2 className="size-4 animate-spin" /> : null}
          {toolId ? "Save changes" : "Park it in the garage"}
        </Button>
      </div>
    </form>
  );
}

function stripNulls(o?: Partial<FormState>): Partial<FormState> {
  if (!o) return {};
  const out: Record<string, unknown> = {};
  for (const [k, v] of Object.entries(o)) out[k] = v === null && k !== "workflow_kind" && k !== "readme_cache" && k !== "repo_stars" && k !== "last_commit_at" ? "" : v;
  return out as Partial<FormState>;
}

function Section({ title, hint, children }: { title: string; hint?: string; children: React.ReactNode }) {
  return (
    <section className="space-y-4">
      <div>
        <h2 className="font-heading text-xl font-bold">{title}</h2>
        {hint && <p className="text-sm text-muted-foreground">{hint}</p>}
      </div>
      {children}
    </section>
  );
}

function Field({ label, hint, required, children }: { label: string; hint?: string; required?: boolean; children: React.ReactNode }) {
  return (
    <div className="space-y-1.5">
      <Label className="text-sm font-semibold">
        {label}
        {required && <span className="text-destructive">*</span>}
      </Label>
      {children}
      {hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  );
}

function FileButton({ accept, onFile, label, disabled }: { accept: string; onFile: (f: File | undefined) => void; label: string; disabled?: boolean }) {
  return (
    <label className={cn("inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm hover:bg-muted", disabled && "pointer-events-none opacity-50")}>
      <Upload className="size-4" /> {label}
      <input type="file" accept={accept} hidden onChange={(e) => onFile(e.target.files?.[0])} />
    </label>
  );
}
