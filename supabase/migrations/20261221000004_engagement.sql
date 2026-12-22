-- Upvotes, "I use this", comments, usage events.

create table public.upvotes (
  tool_id    uuid not null references public.tools (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tool_id, user_id)
);
create index upvotes_user_idx on public.upvotes (user_id);

create table public.uses (
  tool_id    uuid not null references public.tools (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (tool_id, user_id)
);
create index uses_user_idx on public.uses (user_id);

create table public.comments (
  id         uuid primary key default gen_random_uuid(),
  tool_id    uuid not null references public.tools (id) on delete cascade,
  author_id  uuid not null references public.profiles (id) on delete cascade,
  parent_id  uuid references public.comments (id) on delete cascade,
  body       text not null check (char_length(body) between 1 and 5000),
  created_at timestamptz not null default now(),
  edited_at  timestamptz,
  deleted_at timestamptz
);
create index comments_tool_idx on public.comments (tool_id, created_at);

create table public.events (
  id         bigint generated always as identity primary key,
  tool_id    uuid not null references public.tools (id) on delete cascade,
  type       text not null check (type in ('view', 'open', 'run')),
  user_id    uuid references public.profiles (id) on delete set null,
  created_at timestamptz not null default now()
);
create index events_tool_type_time_idx on public.events (tool_id, type, created_at desc);

-- Keep tools.last_activity_at fresh (v2 maintained badge / auto-archive reads it).
create or replace function public.bump_tool_activity()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  update public.tools set last_activity_at = now()
  where id = coalesce(new.tool_id, old.tool_id);
  return null;
end;
$$;

create trigger upvotes_bump_activity after insert on public.upvotes
  for each row execute function public.bump_tool_activity();
create trigger uses_bump_activity after insert on public.uses
  for each row execute function public.bump_tool_activity();
create trigger comments_bump_activity after insert on public.comments
  for each row execute function public.bump_tool_activity();

-- Log a usage event. Views are deduped per user per tool per hour.
create or replace function public.log_tool_event(p_tool_id uuid, p_type text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if auth.uid() is null or not public.is_member() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  if p_type not in ('view', 'open', 'run') then
    raise exception 'bad event type';
  end if;
  if not public.can_see_tool(p_tool_id) then
    return;
  end if;
  if p_type = 'view' and exists (
    select 1 from public.events e
    where e.tool_id = p_tool_id and e.user_id = auth.uid() and e.type = 'view'
      and e.created_at > now() - interval '1 hour'
  ) then
    return;
  end if;
  insert into public.events (tool_id, type, user_id) values (p_tool_id, p_type, auth.uid());
end;
$$;
