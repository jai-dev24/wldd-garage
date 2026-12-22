"use client";

import { useEffect, useRef, useState } from "react";
import { Link2, Loader2, Mic, Plus, Square, Upload, X } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  formatBytes,
  GUIDE_ACCEPT,
  GUIDE_EMOJI,
  GUIDE_MAX_BYTES,
  GUIDE_MAX_ITEMS,
  guideKind,
  hostOf,
  type GuideItem,
} from "@/lib/guide";
import { createClient } from "@/lib/supabase/client";
import { cn } from "@/lib/utils";
import { DEMO_MODE } from "@/lib/demo";

const MAX_RECORDING_SECONDS = 10 * 60;

export function GuideEditor({
  userId,
  items,
  onChange,
  onBusy,
}: {
  userId: string;
  items: GuideItem[];
  onChange: (items: GuideItem[]) => void;
  onBusy: (busy: boolean) => void;
}) {
  const [uploading, setUploading] = useState(false);
  const [linkUrl, setLinkUrl] = useState("");
  const [linkLabel, setLinkLabel] = useState("");
  const [showLink, setShowLink] = useState(false);
  const full = items.length >= GUIDE_MAX_ITEMS;

  // Latest items for async callbacks (uploads finish after renders).
  const itemsRef = useRef(items);
  useEffect(() => {
    itemsRef.current = items;
  }, [items]);

  function busy(b: boolean) {
    setUploading(b);
    onBusy(b);
  }

  async function uploadFile(file: File, name = file.name): Promise<GuideItem> {
    const supabase = createClient();
    const safe = name.replace(/[^A-Za-z0-9._-]+/g, "_").slice(-100) || "file";
    const path = `${userId}/${crypto.randomUUID()}-${safe}`;
    const { error } = await supabase.storage
      .from("guides")
      .upload(path, file, { upsert: false, contentType: file.type || undefined });
    if (error) throw new Error(`${name}: ${error.message}`);
    return { kind: "file", path, name, mime: file.type || "application/octet-stream", size: file.size, label: "" };
  }

  async function addFiles(files: FileList | File[] | null) {
    if (!files) return;
    const list = Array.from(files).slice(0, GUIDE_MAX_ITEMS - itemsRef.current.length);
    if (!list.length) return;
    busy(true);
    try {
      for (const file of list) {
        if (file.size > GUIDE_MAX_BYTES) {
          toast.error(`${file.name} is over 25 MB. Upload it to Drive and add it as a link instead.`);
          continue;
        }
        const item = await uploadFile(file);
        itemsRef.current = [...itemsRef.current, item];
        onChange(itemsRef.current);
      }
    } catch (e) {
      toast.error((e as Error).message);
    } finally {
      busy(false);
    }
  }

  function addLink() {
    const url = linkUrl.trim();
    if (!/^https?:\/\/\S+$/i.test(url)) return void toast.error("Links need to start with https://");
    onChange([...items, { kind: "link", url, label: linkLabel.trim() || hostOf(url) }]);
    setLinkUrl("");
    setLinkLabel("");
    setShowLink(false);
  }

  function update(i: number, patch: Partial<GuideItem>) {
    onChange(items.map((it, j) => (j === i ? ({ ...it, ...patch } as GuideItem) : it)));
  }

  return (
    <div className="space-y-3">
      {items.length > 0 && (
        <ul className="space-y-2">
          {items.map((it, i) => {
            const kind = guideKind(it);
            return (
              <li key={it.kind === "file" ? it.path : `${it.url}-${i}`} className="flex items-center gap-3 rounded-xl border-2 border-border bg-card px-3 py-2">
                <span className="text-xl" aria-hidden>
                  {GUIDE_EMOJI[kind]}
                </span>
                <div className="min-w-0 flex-1">
                  <Input
                    value={it.label}
                    onChange={(e) => update(i, { label: e.target.value })}
                    placeholder={it.kind === "file" ? it.name : hostOf(it.url)}
                    maxLength={120}
                    aria-label="Label"
                    className="h-8 border-0 bg-transparent px-0 font-medium shadow-none focus-visible:ring-0"
                  />
                  <p className="truncate text-xs text-muted-foreground">
                    {it.kind === "file" ? `${it.name} · ${formatBytes(it.size)}` : it.url}
                  </p>
                </div>
                <button
                  type="button"
                  onClick={() => onChange(items.filter((_, j) => j !== i))}
                  className="rounded-md p-1 text-muted-foreground hover:bg-muted hover:text-foreground"
                  aria-label={`Remove ${it.label || (it.kind === "file" ? it.name : it.url)}`}
                >
                  <X className="size-4" />
                </button>
              </li>
            );
          })}
        </ul>
      )}

      <div
        onDragOver={(e) => e.preventDefault()}
        onDrop={(e) => {
          e.preventDefault();
          if (!full && !uploading) addFiles(e.dataTransfer.files);
        }}
        className={cn(
          "flex flex-wrap items-center gap-2 rounded-xl border-2 border-dashed border-foreground/30 p-3",
          full && "opacity-60",
        )}
      >
        {DEMO_MODE ? (
          <span className="text-sm text-muted-foreground">File uploads and voice notes are off in the public demo. Links still work.</span>
        ) : (
        <>
        <label
          className={cn(
            "inline-flex cursor-pointer items-center gap-1.5 rounded-lg border border-border bg-card px-3 py-1.5 text-sm font-medium hover:bg-muted",
            (uploading || full) && "pointer-events-none opacity-50",
          )}
        >
          {uploading ? <Loader2 className="size-4 animate-spin" /> : <Upload className="size-4" />}
          {uploading ? "Uploading…" : "Upload files"}
          <input
            type="file"
            accept={GUIDE_ACCEPT}
            multiple
            hidden
            disabled={uploading || full}
            onChange={(e) => {
              addFiles(e.target.files);
              e.target.value = "";
            }}
          />
        </label>

        <VoiceRecorder
          disabled={uploading || full}
          onRecorded={async (file) => {
            busy(true);
            try {
              const item = await uploadFile(file);
              onChange([...itemsRef.current, { ...item, label: "Voice walkthrough" }]);
              toast.success("Voice note added");
            } catch (e) {
              toast.error((e as Error).message);
            } finally {
              busy(false);
            }
          }}
        />
        </>
        )}

        <Button type="button" variant="outline" size="sm" disabled={full} onClick={() => setShowLink((v) => !v)} className="bg-card">
          <Link2 className="size-4" /> Add a link
        </Button>

        <span className="text-xs text-muted-foreground">
          PDF, Word, slides, sheets, audio, video or images · 25 MB each · drag files here
        </span>
      </div>

      {showLink && (
        <div className="flex flex-col gap-2 rounded-xl border-2 border-border bg-card p-3 sm:flex-row">
          <Input
            value={linkUrl}
            onChange={(e) => setLinkUrl(e.target.value)}
            placeholder="https://docs.google.com/… or Notion, Loom, Drive"
            className="sm:flex-[2]"
            autoFocus
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLink();
              }
            }}
          />
          <Input
            value={linkLabel}
            onChange={(e) => setLinkLabel(e.target.value)}
            placeholder="Label (optional)"
            maxLength={120}
            className="sm:flex-1"
            onKeyDown={(e) => {
              if (e.key === "Enter") {
                e.preventDefault();
                addLink();
              }
            }}
          />
          <Button type="button" onClick={addLink} disabled={!linkUrl.trim()}>
            <Plus className="size-4" /> Add
          </Button>
        </div>
      )}
    </div>
  );
}

function VoiceRecorder({ disabled, onRecorded }: { disabled?: boolean; onRecorded: (file: File) => void }) {
  const [recording, setRecording] = useState(false);
  const [seconds, setSeconds] = useState(0);
  const recRef = useRef<MediaRecorder | null>(null);
  const timerRef = useRef<ReturnType<typeof setInterval> | null>(null);

  useEffect(
    () => () => {
      if (timerRef.current) clearInterval(timerRef.current);
      recRef.current?.stream.getTracks().forEach((t) => t.stop());
    },
    [],
  );

  async function start() {
    if (typeof MediaRecorder === "undefined" || !navigator.mediaDevices?.getUserMedia) {
      return void toast.error("This browser can't record audio. Upload a voice memo file instead.");
    }
    let stream: MediaStream;
    try {
      stream = await navigator.mediaDevices.getUserMedia({ audio: true });
    } catch {
      return void toast.error("Microphone access was blocked. Allow it in the browser to record.");
    }
    const mimeType = ["audio/webm;codecs=opus", "audio/webm", "audio/mp4", "audio/ogg"].find((t) => MediaRecorder.isTypeSupported(t));
    const rec = new MediaRecorder(stream, mimeType ? { mimeType } : undefined);
    const chunks: Blob[] = [];
    rec.ondataavailable = (e) => e.data.size && chunks.push(e.data);
    rec.onstop = () => {
      stream.getTracks().forEach((t) => t.stop());
      if (timerRef.current) clearInterval(timerRef.current);
      setRecording(false);
      const type = (rec.mimeType || "audio/webm").split(";")[0];
      const ext = type.includes("mp4") ? "m4a" : type.includes("ogg") ? "ogg" : "webm";
      const blob = new Blob(chunks, { type });
      if (blob.size < 1000) return void toast.error("That recording was empty");
      const stamp = new Date().toISOString().slice(0, 16).replace(/[T:]/g, "-");
      onRecorded(new File([blob], `voice-note-${stamp}.${ext}`, { type }));
    };
    recRef.current = rec;
    rec.start(1000);
    setSeconds(0);
    setRecording(true);
    timerRef.current = setInterval(() => {
      setSeconds((s) => {
        if (s + 1 >= MAX_RECORDING_SECONDS && rec.state === "recording") rec.stop();
        return s + 1;
      });
    }, 1000);
  }

  function stop() {
    if (recRef.current?.state === "recording") recRef.current.stop();
  }

  if (recording) {
    return (
      <Button type="button" size="sm" onClick={stop} className="border-2 border-destructive bg-destructive text-white hover:bg-destructive/90">
        <Square className="size-3.5 fill-current" /> Stop · {Math.floor(seconds / 60)}:{String(seconds % 60).padStart(2, "0")}
        <span className="ml-1 size-2 animate-pulse rounded-full bg-white" aria-hidden />
      </Button>
    );
  }
  return (
    <Button type="button" variant="outline" size="sm" disabled={disabled} onClick={start} className="bg-card">
      <Mic className="size-4" /> Record a voice note
    </Button>
  );
}
