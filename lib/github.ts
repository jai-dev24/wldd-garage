import "server-only";

export type RepoRef = { owner: string; repo: string };

export type RepoPreview = {
  repoUrl: string;
  name: string;
  suggestedSlug: string;
  description: string | null;
  homepage: string | null;
  stars: number;
  topics: string[];
  defaultBranch: string;
  lastCommitAt: string | null;
  readme: string | null;
  isPrivate: boolean;
};

export class GitHubError extends Error {
  constructor(message: string, public status: number) {
    super(message);
  }
}

/** Accepts github.com/owner/repo URLs (with or without https, .git, /tree/..., etc.). */
export function parseRepoUrl(input: string): RepoRef | null {
  const trimmed = input.trim().replace(/^git@github\.com:/, "https://github.com/");
  const m = trimmed.match(/^(?:https?:\/\/)?(?:www\.)?github\.com\/([A-Za-z0-9-]+)\/([A-Za-z0-9._-]+?)(?:\.git)?(?:[/?#].*)?$/);
  if (!m) return null;
  return { owner: m[1], repo: m[2] };
}

export function canonicalRepoUrl({ owner, repo }: RepoRef) {
  return `https://github.com/${owner}/${repo}`;
}

export function slugify(s: string) {
  return s
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 60)
    .replace(/-+$/g, "");
}

function headers(accept = "application/vnd.github+json"): HeadersInit {
  const h: Record<string, string> = {
    Accept: accept,
    "X-GitHub-Api-Version": "2022-11-28",
    "User-Agent": "wldd-garage-internal-tools",
  };
  if (process.env.GITHUB_TOKEN) h.Authorization = `Bearer ${process.env.GITHUB_TOKEN}`;
  return h;
}

async function gh(path: string, accept?: string): Promise<Response> {
  const res = await fetch(`https://api.github.com${path}`, { headers: headers(accept), cache: "no-store" });
  if (res.status === 403 || res.status === 429) {
    const remaining = res.headers.get("x-ratelimit-remaining");
    if (remaining === "0") {
      const reset = Number(res.headers.get("x-ratelimit-reset") ?? 0) * 1000;
      const mins = Math.max(1, Math.ceil((reset - Date.now()) / 60000));
      throw new GitHubError(`GitHub rate limit hit. Try again in about ${mins} min${process.env.GITHUB_TOKEN ? "" : " (set GITHUB_TOKEN to raise the limit)"}.`, 429);
    }
  }
  return res;
}

export async function fetchRepoPreview(ref: RepoRef): Promise<RepoPreview> {
  const base = `/repos/${ref.owner}/${ref.repo}`;
  const repoRes = await gh(base);
  if (repoRes.status === 404) {
    throw new GitHubError("Repo not found. If it's private, the Garage's GitHub token needs access to it.", 404);
  }
  if (!repoRes.ok) throw new GitHubError(`GitHub said ${repoRes.status}`, repoRes.status);
  const repo = await repoRes.json();

  const [readmeRes, commitsRes] = await Promise.all([
    gh(`${base}/readme`, "application/vnd.github.raw+json"),
    gh(`${base}/commits?per_page=1`),
  ]);

  let readme: string | null = null;
  if (readmeRes.ok) {
    readme = (await readmeRes.text()).slice(0, 200_000);
  }

  let lastCommitAt: string | null = repo.pushed_at ?? null;
  if (commitsRes.ok) {
    const commits = await commitsRes.json();
    lastCommitAt = commits?.[0]?.commit?.committer?.date ?? commits?.[0]?.commit?.author?.date ?? lastCommitAt;
  }

  const prettyName = String(repo.name)
    .replace(/[-_]+/g, " ")
    .replace(/\b\w/g, (c: string) => c.toUpperCase());

  return {
    repoUrl: canonicalRepoUrl({ owner: repo.owner.login, repo: repo.name }),
    name: prettyName,
    suggestedSlug: slugify(repo.name),
    description: repo.description ?? null,
    homepage: repo.homepage || null,
    stars: repo.stargazers_count ?? 0,
    topics: (repo.topics ?? []).slice(0, 12),
    defaultBranch: repo.default_branch ?? "main",
    lastCommitAt,
    readme,
    isPrivate: Boolean(repo.private),
  };
}
