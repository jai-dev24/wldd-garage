# 🔧 WLDD Garage

An internal tools platform, built for WLDD (a Bengaluru media company running 60+ meme and content channels). Anyone at the company who builds something (an app, a script, an automation, an AI workflow) puts it in the Garage, so the rest of the team can find it, use it, upvote it, give the builder feedback, and wish for the tools nobody has built yet. Think Product Hunt meets open source, but private to one company.

**Try the public demo: https://wldd-garage-demo.vercel.app** (no login; you enter as a guest).

> This is the public copy of the code. The real company deployment is locked to the company's Google Workspace and its data stays private. Here the company domain is replaced with `example.com`, and every person, tool and wish in the seed data is made up.

### Public demo mode

Set `NEXT_PUBLIC_DEMO_MODE=true` and point the app at a **separate** Supabase project to run it the way the public demo does:

- No login: each visitor gets a Supabase anonymous "guest" account (enable *Anonymous sign-ins* in that project's Auth settings).
- After the migrations and `supabase/seed.sql`, run `supabase/demo/demo_setup.sql` on the demo database. It lets guests in, blocks their uploads, and wipes everything guests did every night with `pg_cron`.
- Never run `demo_setup.sql` or turn on demo mode for a real company deployment.

**What's in v1**

- Google sign-in, locked to `@example.com` (checked in the browser, the auth callback, every RLS policy, and a database trigger that refuses any other email)
- Home: search (prefix + fuzzy), category filter, *New this week*, *Most used*, *Building now*
- Tool pages for four kinds of tool: **hosted** (live link), **embeddable** (single-file HTML running in a sandboxed iframe), **code** (repo, README, setup steps), **AI workflow** (Claude skill, prompt chain, n8n or Make flow as pasted text or an uploaded file)
- README, stars and last commit pulled from GitHub; upvotes, "I use this", threaded comments, view/open/run counts
- Submit / edit form: paste a GitHub URL and the form fills itself; fields adapt to the type
- Secret check on save: warns if the README, description, setup steps, embed code or flow looks like it contains API keys, tokens, webhooks or private keys
- Builder profiles, a builders directory, multiple builders per tool
- Wishlist (request board): post, upvote, claim, mark done with a link to the tool
- Admin: reports, secret warnings, hide/unhide, transfer ownership, add admins

## Stack

Next.js 16 (App Router, Server Actions, `proxy.ts`) · TypeScript · Tailwind v4 · shadcn/ui (Base UI) · Supabase (Postgres + RLS, Auth, Storage) · GitHub REST API · Vercel

## Run it locally

You need Node 20+, Docker (Docker Desktop or [Colima](https://github.com/abiosoft/colima)) and the [Supabase CLI](https://supabase.com/docs/guides/cli).

```bash
npm install
```

```bash
cp .env.example .env.local
```

```bash
cp supabase/.env.example supabase/.env
```

Fill in `supabase/.env` with a Google OAuth client (see [Google sign-in](#google-sign-in)), then:

```bash
supabase start
```

`supabase start` applies every migration in `supabase/migrations` and loads `supabase/seed.sql` (8 example people, 10 example tools, comments, wishes). Copy the `API_URL` and `PUBLISHABLE_KEY` it prints into `.env.local`.

```bash
npm run dev
```

Open http://127.0.0.1:3000 and sign in with your `@example.com` Google account.

To make yourself the first admin, run this once in Supabase Studio (http://127.0.0.1:54323 → SQL editor) after you've signed in:

```sql
update public.profiles set is_admin = true where email = 'you@example.com';
```

After that, admins manage everyone from **Admin → People** (`/admin/users`): see what each person builds, uses and comments on; add people in advance with their team, role and admin rights; edit details; deactivate someone (signs them out and blocks access, keeps their tools up); or delete them for good after handing their tools to someone else.

Useful commands:

| Command | What it does |
| --- | --- |
| `supabase db reset` | Rebuild the local database from migrations + seed |
| `supabase gen types typescript --local > lib/supabase/database.types.ts` | Regenerate DB types after a schema change |
| `supabase migration new <name>` | Start a new migration file |
| `npm run build` / `npm run lint` | Production build / lint |

The seeded people have no Google identity, so nobody can sign in as them. They exist so the UI looks real.

## Environment variables

| Variable | Where | Notes |
| --- | --- | --- |
| `NEXT_PUBLIC_SUPABASE_URL` | `.env.local`, Vercel | Supabase API URL |
| `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY` | `.env.local`, Vercel | Publishable (anon) key. Safe in the browser: RLS protects the data |
| `NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN` | `.env.local`, Vercel | `example.com`. Must match `public.allowed_email_domain()` in the database |
| `GITHUB_TOKEN` | `.env.local`, Vercel | Server only. Optional; raises GitHub's rate limit and allows private org repos |
| `SUPABASE_AUTH_EXTERNAL_GOOGLE_CLIENT_ID` / `_SECRET` | `supabase/.env` | Local Google sign-in only. In production these live in the Supabase dashboard |

The app never uses the Supabase service-role/secret key. Everything runs as the signed-in user, and Row Level Security decides what they can do.

## Google sign-in

1. In [Google Cloud console](https://console.cloud.google.com/), create a project (or use an existing WLDD one).
2. **OAuth consent screen**: choose **Internal**. With a Google Workspace org this alone restricts sign-in to WLDD accounts, on top of the Garage's own checks.
3. **Credentials → Create credentials → OAuth client ID → Web application**. Add these **Authorized redirect URIs**:
   - Local: `http://127.0.0.1:54321/auth/v1/callback`
   - Production: `https://<your-project-ref>.supabase.co/auth/v1/callback`
4. Put the client ID and secret in `supabase/.env` for local dev, and in the Supabase dashboard (**Authentication → Sign In / Providers → Google**) for production.

## Deploy (Supabase + Vercel)

### 1. Supabase project

1. Create a project at [supabase.com](https://supabase.com) (region `ap-south-1` Mumbai is closest to Bengaluru).
2. Link and push the schema (this pushes migrations only, **not** the seed data):

   ```bash
   supabase login
   ```

   ```bash
   supabase link --project-ref <your-project-ref>
   ```

   ```bash
   supabase db push
   ```

3. **Authentication → Sign In / Providers**: enable **Google** with your client ID/secret; turn **Email** off.
4. **Authentication → URL Configuration**:
   - Site URL: `https://<your-vercel-domain>`
   - Redirect URLs: `https://<your-vercel-domain>/auth/callback` (add preview URLs if you want sign-in on Vercel previews, e.g. `https://*-<team>.vercel.app/auth/callback`)
5. Copy the project URL and publishable key from **Project Settings → API Keys**.

### 2. Vercel

1. Push this folder to a GitHub repo and import it in Vercel (framework preset: Next.js, no build settings to change).
2. Add the environment variables from the table above (`NEXT_PUBLIC_SUPABASE_URL`, `NEXT_PUBLIC_SUPABASE_PUBLISHABLE_KEY`, `NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN`, `GITHUB_TOKEN`).
3. Deploy, sign in, and make yourself admin with the SQL above (Supabase dashboard → SQL editor).

### Changing the allowed domain

Change it in two places: `NEXT_PUBLIC_ALLOWED_EMAIL_DOMAIN`, and `public.allowed_email_domain()` (add a new migration that replaces the function).

## How it's put together

```
app/
  (auth)/login           Google button
  auth/callback|denied|signout
  (app)/                 everything behind sign-in: home, tools/[slug], tools/[slug]/edit,
                         submit, people, people/[id], people/me/edit, requests, admin
components/              UI (components/ui is shadcn)
lib/
  actions/               Server Actions (tools, engagement, requests, profile, admin)
  supabase/              server + browser clients, session refresh, generated DB types
  github.ts              repo URL parsing, README / stars / last commit
  secret-scan.ts         credential patterns + entropy check
  validators.ts          zod schemas
proxy.ts                 refreshes the session, sends signed-out visitors to /login
supabase/
  migrations/            schema, RLS, storage, functions
  seed.sql               local example data
```

**Data model.** `profiles`, `tools` (one table for all four types, with a check that a *live* tool has what its type needs), `tool_builders`, `upvotes`, `uses`, `comments` (threaded, soft delete), `events` (view/open/run), `requests` + `request_votes`, `flags`. The `tool_cards` view and `search_tools()` function power lists and search.

**Security.**

- RLS is on for every table. Signed-out (`anon`) users get nothing; signed-in users also need a `@example.com` email in their JWT.
- Users can only write specific columns: nobody can set `is_admin`, `owner_id` or `is_hidden` directly. Those go through admin-only database functions (`set_tool_hidden`, `transfer_tool_ownership`, `set_admin`, `resolve_flag`).
- Hidden tools are visible only to their builders and admins.
- Embeddable tools run in `<iframe sandbox>` **without** `allow-same-origin`, so their code can't read the Garage's cookies or session or call its APIs as the viewer.
- Storage buckets are private; files are served through short-lived signed URLs, and users can only write inside their own folder.
- The secret check is a safety net, not a guarantee. It warns and records what it found for admins; it can be overridden after the person confirms.

## Ready for v2

The v1 schema already has room for:

- **Slack**: `lib/notify.ts` is called when a tool goes live (currently a no-op); `profiles.slack_handle` for mentions.
- **Forks / "build on top of this"**: `tools.forked_from_id` (the tool page already shows it).
- **Usage dashboard and leaderboard**: `events` + `tool_stats()` / `tool_cards`.
- **MCP server** (`search_tools` / `get_tool`): call the `search_tools()` database function and read `tools` by slug.
- **Maintained badge / auto-archive after 90 days**: `tools.last_activity_at` is bumped on upvotes, uses and comments; a scheduled job can archive anything stale.
