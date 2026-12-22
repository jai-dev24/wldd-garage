"use client";

import { useState, useTransition } from "react";
import { Flag } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Textarea } from "@/components/ui/textarea";
import { flagTool } from "@/lib/actions/engagement";

export function FlagButton({ toolId }: { toolId: string }) {
  const [open, setOpen] = useState(false);
  const [reason, setReason] = useState("");
  const [pending, start] = useTransition();
  return (
    <Dialog open={open} onOpenChange={setOpen}>
      <DialogTrigger className="flex items-center gap-1.5 text-xs text-muted-foreground hover:text-destructive">
        <Flag className="size-3.5" /> Report a problem
      </DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Report this tool</DialogTitle>
          <DialogDescription>Broken link, leaked key, wrong owner? Admins will take a look.</DialogDescription>
        </DialogHeader>
        <Textarea value={reason} onChange={(e) => setReason(e.target.value)} rows={4} placeholder="What's wrong?" maxLength={1000} />
        <DialogFooter>
          <Button
            disabled={pending || reason.trim().length < 3}
            onClick={() =>
              start(async () => {
                const res = await flagTool(toolId, reason);
                if (!res.ok) return void toast.error(res.error);
                toast.success("Thanks, the admins have been told");
                setReason("");
                setOpen(false);
              })
            }
          >
            Send report
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  );
}
