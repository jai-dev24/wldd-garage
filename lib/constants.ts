export const APP_NAME = "WLDD Garage";

/** Sign-in domain. Must match public.allowed_email_domain() in the database. */
export const ALLOWED_EMAIL_DOMAIN = (process.env.NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN ?? "example.com").toLowerCase();

export function isAllowedEmail(email: string | null | undefined): boolean {
  if (!email) return false;
  return email.toLowerCase().split("@")[1] === ALLOWED_EMAIL_DOMAIN;
}

export const CATEGORIES = [
  "Content",
  "Distribution",
  "Analytics",
  "Ops",
  "Sales",
  "AI",
  "Dev",
  "Design",
  "Other",
] as const;
export type Category = (typeof CATEGORIES)[number];

export const CATEGORY_EMOJI: Record<Category, string> = {
  Content: "✍️",
  Distribution: "📣",
  Analytics: "📈",
  Ops: "🧰",
  Sales: "🤝",
  AI: "🤖",
  Dev: "🛠️",
  Design: "🎨",
  Other: "🧃",
};

export const STATUSES = ["idea", "building", "live", "archived"] as const;
export type ToolStatus = (typeof STATUSES)[number];

export const STATUS_LABEL: Record<ToolStatus, string> = {
  idea: "💡 Idea",
  building: "🔨 Building",
  live: "🟢 Live",
  archived: "🪦 Archived",
};

export const TOOL_TYPES = ["hosted", "embeddable", "code", "ai_workflow"] as const;
export type ToolType = (typeof TOOL_TYPES)[number];

export const TYPE_LABEL: Record<ToolType, string> = {
  hosted: "Hosted app",
  embeddable: "Runs in the Garage",
  code: "Code / script",
  ai_workflow: "AI workflow",
};

export const TYPE_HELP: Record<ToolType, string> = {
  hosted: "It lives at a URL people can open.",
  embeddable: "A single HTML file that runs right on the tool page, sandboxed.",
  code: "A repo people clone and run.",
  ai_workflow: "A Claude skill, prompt chain, or n8n / Make flow.",
};

export const WORKFLOW_KINDS = ["claude_skill", "prompt_chain", "n8n", "make", "other"] as const;
export type WorkflowKind = (typeof WORKFLOW_KINDS)[number];
export const WORKFLOW_LABEL: Record<WorkflowKind, string> = {
  claude_skill: "Claude skill",
  prompt_chain: "Prompt chain",
  n8n: "n8n flow",
  make: "Make scenario",
  other: "Other",
};

export const TEAMS = [
  "Content",
  "Design",
  "Growth",
  "Social",
  "Distribution",
  "Data",
  "Partnerships",
  "Sales",
  "Finance",
  "Ops",
  "Tech",
  "Leadership",
] as const;

export const MAX_EMBED_BYTES = 500 * 1024;
