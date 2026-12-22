-- Flags + admin-only operations.

create table public.flags (
  id          uuid primary key default gen_random_uuid(),
  tool_id     uuid not null references public.tools (id) on delete cascade,
  reporter_id uuid not null references public.profiles (id) on delete cascade,
  reason      text not null check (char_length(reason) between 3 and 1000),
  created_at  timestamptz not null default now(),
  resolved_by uuid references public.profiles (id) on delete set null,
  resolved_at timestamptz
);
create index flags_open_idx on public.flags (created_at desc) where resolved_at is null;

create or replace function public.assert_admin()
returns void
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  if not public.is_admin() then
    raise exception 'Admins only' using errcode = '42501';
  end if;
end;
$$;

create or replace function public.set_tool_hidden(p_tool_id uuid, p_hidden boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  update public.tools
    set is_hidden = p_hidden, hidden_reason = case when p_hidden then p_reason else null end
    where id = p_tool_id;
end;
$$;

create or replace function public.transfer_tool_ownership(p_tool_id uuid, p_new_owner uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  if not exists (select 1 from public.profiles where id = p_new_owner) then
    raise exception 'new owner not found';
  end if;
  update public.tools set owner_id = p_new_owner where id = p_tool_id;
  -- trigger tools_add_owner_as_builder adds them as a builder
end;
$$;

create or replace function public.resolve_flag(p_flag_id uuid)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  update public.flags set resolved_by = auth.uid(), resolved_at = now()
    where id = p_flag_id and resolved_at is null;
end;
$$;

create or replace function public.set_admin(p_profile_id uuid, p_is_admin boolean)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  if p_profile_id = auth.uid() and not p_is_admin then
    raise exception 'You cannot remove your own admin rights';
  end if;
  update public.profiles set is_admin = p_is_admin where id = p_profile_id;
end;
$$;
