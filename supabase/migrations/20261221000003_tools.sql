-- Tools and their builders.

create table public.tools (
  id               uuid primary key default gen_random_uuid(),
  slug             text not null unique
                     check (slug ~ '^[a-z0-9]+(-[a-z0-9]+)*$' and char_length(slug) between 2 and 60),
  name             text not null check (char_length(name) between 1 and 80),
  tagline          text not null default '' check (char_length(tagline) <= 140),
  description      text not null default '' check (char_length(description) <= 20000),
  type             text not null check (type in ('hosted', 'embeddable', 'code', 'ai_workflow')),
  category         text not null check (category in ('Content', 'Distribution', 'Analytics', 'Ops', 'Sales', 'AI', 'Dev', 'Design', 'Other')),
  tags             text[] not null default '{}' check (cardinality(tags) <= 12),
  status           text not null default 'building' check (status in ('idea', 'building', 'live', 'archived')),

  live_url         text check (live_url ~* '^https?://'),
  repo_url         text check (repo_url ~* '^https://github\.com/[^/]+/[^/]+'),
  readme_cache     text,
  readme_fetched_at timestamptz,
  repo_stars       integer,
  last_commit_at   timestamptz,
  demo_video_url   text check (demo_video_url ~* '^https?://'),

  embed_html       text check (octet_length(embed_html) <= 512000),       -- embeddable only
  flow_file_path   text,                                                  -- storage path in "flows" bucket
  flow_text        text check (char_length(flow_text) <= 100000),         -- pasted prompt / flow JSON
  workflow_kind    text check (workflow_kind in ('claude_skill', 'prompt_chain', 'n8n', 'make', 'other')),

  setup_steps      text check (char_length(setup_steps) <= 20000),
  access_notes     text check (char_length(access_notes) <= 2000),        -- which keys/accounts are needed, never the keys
  useful_for       text[] not null default '{}',
  problem_solved   text check (char_length(problem_solved) <= 2000),
  screenshot_paths text[] not null default '{}',

  owner_id         uuid not null references public.profiles (id) on delete restrict,
  forked_from_id   uuid references public.tools (id) on delete set null,  -- v2: "build on top of this"

  is_hidden        boolean not null default false,
  hidden_reason    text,
  secret_warnings  jsonb not null default '[]'::jsonb,

  last_activity_at timestamptz not null default now(),                   -- v2: maintained badge / auto-archive
  created_at       timestamptz not null default now(),
  updated_at       timestamptz not null default now(),

  search tsvector generated always as (
    setweight(to_tsvector('simple'::regconfig, coalesce(name, '')), 'A') ||
    setweight(to_tsvector('simple'::regconfig, coalesce(tagline, '')), 'B') ||
    setweight(to_tsvector('simple'::regconfig, public.immutable_array_to_string(tags, ' ')), 'B') ||
    setweight(to_tsvector('english'::regconfig, coalesce(description, '') || ' ' || coalesce(problem_solved, '')), 'C')
  ) stored,

  -- A tool marked live must have what its type needs to be usable.
  constraint live_tool_has_type_fields check (
    status <> 'live' or (
      (type <> 'hosted'      or live_url is not null) and
      (type <> 'embeddable'  or embed_html is not null) and
      (type <> 'code'        or repo_url is not null) and
      (type <> 'ai_workflow' or flow_file_path is not null or flow_text is not null)
    )
  )
);

create index tools_search_idx on public.tools using gin (search);
create index tools_name_trgm_idx on public.tools using gin (name extensions.gin_trgm_ops);
create index tools_category_idx on public.tools (category);
create index tools_status_idx on public.tools (status);
create index tools_owner_idx on public.tools (owner_id);
create index tools_created_idx on public.tools (created_at desc);
create index tools_tags_idx on public.tools using gin (tags);

create trigger tools_set_updated_at
  before update on public.tools
  for each row execute function public.set_updated_at();

create table public.tool_builders (
  tool_id    uuid not null references public.tools (id) on delete cascade,
  profile_id uuid not null references public.profiles (id) on delete cascade,
  added_at   timestamptz not null default now(),
  primary key (tool_id, profile_id)
);
create index tool_builders_profile_idx on public.tool_builders (profile_id);

-- Owner is always a builder.
create or replace function public.add_owner_as_builder()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.tool_builders (tool_id, profile_id)
  values (new.id, new.owner_id)
  on conflict do nothing;
  return new;
end;
$$;

create trigger tools_add_owner_as_builder
  after insert or update of owner_id on public.tools
  for each row execute function public.add_owner_as_builder();

create or replace function public.is_tool_builder(p_tool_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tool_builders b
    where b.tool_id = p_tool_id and b.profile_id = auth.uid()
  )
$$;

create or replace function public.is_tool_owner(p_tool_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tools t
    where t.id = p_tool_id and t.owner_id = auth.uid()
  )
$$;

-- Can the current user see this tool? (hidden tools: only builders + admins)
create or replace function public.can_see_tool(p_tool_id uuid)
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.tools t
    where t.id = p_tool_id
      and (not t.is_hidden or public.is_admin() or public.is_tool_builder(t.id))
  )
$$;
