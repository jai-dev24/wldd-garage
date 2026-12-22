import type { Metadata } from "next";
import { ToolForm } from "@/components/tool-form";
import { requireUser } from "@/lib/auth";

export const metadata: Metadata = { title: "Submit a tool" };

export default async function SubmitPage({ searchParams }: PageProps<"/submit">) {
  const user = await requireUser();
  const { repo } = await searchParams;
  return (
    <div className="mx-auto max-w-3xl space-y-8">
      <div>
        <h1 className="font-heading text-4xl font-extrabold tracking-tight">
          Park something in the <span className="highlight">garage</span>
        </h1>
        <p className="mt-2 text-muted-foreground">
          Finished, half-built or just an idea: if you made it, it goes here. Takes two minutes.
        </p>
      </div>
      <ToolForm userId={user.id} initial={typeof repo === "string" ? { repo_url: repo } : undefined} />
    </div>
  );
}
