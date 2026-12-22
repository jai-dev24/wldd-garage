"use client";

import { useState, useTransition } from "react";
import { useRouter } from "next/navigation";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { updateProfile } from "@/lib/actions/profile";
import { TEAMS } from "@/lib/constants";

type P = { name: string; team: string | null; role: string | null; bio: string | null; slack_handle: string | null };

export function ProfileForm({ userId, initial }: { userId: string; initial: P }) {
  const [p, setP] = useState(initial);
  const [pending, start] = useTransition();
  const router = useRouter();
  const set = (k: keyof P, v: string) => setP((s) => ({ ...s, [k]: v }));

  return (
    <form
      className="space-y-5"
      onSubmit={(e) => {
        e.preventDefault();
        start(async () => {
          const res = await updateProfile(p);
          if (!res.ok) return void toast.error(res.error);
          toast.success("Profile saved");
          router.push(`/people/${userId}`);
        });
      }}
    >
      <div className="space-y-1.5">
        <Label>Name</Label>
        <Input value={p.name} onChange={(e) => set("name", e.target.value)} required maxLength={80} className="bg-card" />
      </div>
      <div className="grid gap-4 sm:grid-cols-2">
        <div className="space-y-1.5">
          <Label>Team</Label>
          <select value={p.team ?? ""} onChange={(e) => set("team", e.target.value)} className="h-9 w-full rounded-lg border border-input bg-card px-2.5 text-sm">
            <option value="">Pick one</option>
            {TEAMS.map((t) => (
              <option key={t}>{t}</option>
            ))}
          </select>
        </div>
        <div className="space-y-1.5">
          <Label>Role</Label>
          <Input value={p.role ?? ""} onChange={(e) => set("role", e.target.value)} maxLength={80} placeholder="Video editor" className="bg-card" />
        </div>
      </div>
      <div className="space-y-1.5">
        <Label>Bio</Label>
        <Textarea value={p.bio ?? ""} onChange={(e) => set("bio", e.target.value)} rows={3} maxLength={1000} placeholder="What do you build? What should people ask you about?" className="bg-card" />
      </div>
      <div className="space-y-1.5">
        <Label>Slack handle</Label>
        <Input value={p.slack_handle ?? ""} onChange={(e) => set("slack_handle", e.target.value)} maxLength={60} placeholder="@you" className="bg-card" />
      </div>
      <Button type="submit" disabled={pending} className="border-2 border-foreground bg-shed font-semibold text-shed-foreground hover:bg-shed/80">
        Save profile
      </Button>
    </form>
  );
}
