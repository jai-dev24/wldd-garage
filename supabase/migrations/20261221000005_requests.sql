-- "I wish we had a tool for X" board.

create table public.requests (
  id             uuid primary key default gen_random_uuid(),
  title          text not null check (char_length(title) between 3 and 140),
  description    text not null default '' check (char_length(description) <= 5000),
  requested_by   uuid not null references public.profiles (id) on delete cascade,
  claimed_by     uuid references public.profiles (id) on delete set null,
  claimed_at     timestamptz,
  status         text not null default 'open' check (status in ('open', 'claimed', 'done', 'wontdo')),
  linked_tool_id uuid references public.tools (id) on delete set null,
  created_at     timestamptz not null default now(),
  updated_at     timestamptz not null default now()
);
create index requests_status_idx on public.requests (status, created_at desc);

create trigger requests_set_updated_at
  before update on public.requests
  for each row execute function public.set_updated_at();

create table public.request_votes (
  request_id uuid not null references public.requests (id) on delete cascade,
  user_id    uuid not null references public.profiles (id) on delete cascade,
  created_at timestamptz not null default now(),
  primary key (request_id, user_id)
);

-- Claim / unclaim an open request (anyone can claim; only the claimer or an admin can unclaim).
create or replace function public.claim_request(p_request_id uuid, p_claim boolean default true)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.requests;
begin
  if auth.uid() is null or not public.is_member() then
    raise exception 'not allowed' using errcode = '42501';
  end if;
  select * into r from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'request not found';
  end if;

  if p_claim then
    if r.status <> 'open' then
      raise exception 'This request is already %', r.status;
    end if;
    update public.requests
      set claimed_by = auth.uid(), claimed_at = now(), status = 'claimed'
      where id = p_request_id;
  else
    if r.claimed_by is distinct from auth.uid() and not public.is_admin() then
      raise exception 'Only the person who claimed this can unclaim it' using errcode = '42501';
    end if;
    update public.requests
      set claimed_by = null, claimed_at = null, status = 'open'
      where id = p_request_id and status = 'claimed';
  end if;
end;
$$;

-- Mark a request done, linking the tool that solved it.
create or replace function public.complete_request(p_request_id uuid, p_tool_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  r public.requests;
begin
  select * into r from public.requests where id = p_request_id for update;
  if not found then
    raise exception 'request not found';
  end if;
  if auth.uid() is null
     or (r.claimed_by is distinct from auth.uid() and r.requested_by <> auth.uid() and not public.is_admin()) then
    raise exception 'Only the requester, the claimer or an admin can complete this' using errcode = '42501';
  end if;
  if p_tool_id is not null and not public.can_see_tool(p_tool_id) then
    raise exception 'tool not found';
  end if;
  update public.requests
    set status = 'done', linked_tool_id = p_tool_id,
        claimed_by = coalesce(claimed_by, auth.uid()), claimed_at = coalesce(claimed_at, now())
    where id = p_request_id;
end;
$$;
