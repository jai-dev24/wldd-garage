"use client";

import { useTransition } from "react";
import { useRouter } from "next/navigation";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import { Button } from "@/components/ui/button";
import { claimRequest } from "@/lib/actions/requests";

export function PickUpButton({ requestId }: { requestId: string }) {
  const router = useRouter();
  const [pending, start] = useTransition();
  return (
    <Button
      size="sm"
      disabled={pending}
      onClick={() =>
        start(async () => {
          const res = await claimRequest(requestId, true);
          if (!res.ok) return void toast.error(res.error ?? "Couldn't pick it up");
          toast.success("It's yours. The person who wished for it has been told 🙌");
          router.refresh();
        })
      }
      className="shrink-0 border-2 border-foreground bg-shed font-semibold text-shed-foreground hover:bg-shed/80"
    >
      {pending ? <Loader2 className="size-4 animate-spin" /> : "🙋 I'll build it"}
    </Button>
  );
}
