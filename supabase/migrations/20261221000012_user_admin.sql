-- Admin user management: see everyone and what they do, pre-add people,
-- edit team/role, deactivate (blocks sign-in and all data access), or delete.

-- ---------- deactivation ----------
alter table public.profiles
  add column is_active boolean not null default true,
  add column deactivated_at timestamptz,
  add column deactivated_reason text check (char_length(deactivated_reason) <= 500);

-- Members are company accounts that an admin hasn't switched off.
-- SECURITY DEFINER so it can read profiles without tripping profiles' own RLS.
create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select coalesce(lower(auth.jwt() ->> 'email'), '') like ('%@' || public.allowed_email_domain())
     and not exists (select 1 from public.profiles p where p.id = auth.uid() and not p.is_active)
$$;

-- ---------- invites (pre-add people before they first sign in) ----------
create table public.user_invites (
  email       text primary key check (email = lower(email) and email like '%@%'),
  name        text check (char_length(name) <= 80),
  team        text check (char_length(team) <= 60),
  role        text check (char_length(role) <= 80),
  make_admin  boolean not null default false,
  invited_by  uuid references public.profiles (id) on delete set null,
  created_at  timestamptz not null default now(),
  accepted_at timestamptz
);

alter table public.user_invites enable row level security;
revoke all on public.user_invites from anon, authenticated;
grant select, insert, delete on public.user_invites to authenticated;

create policy "admins read invites" on public.user_invites
  for select to authenticated using (public.is_admin());
create policy "admins add invites" on public.user_invites
  for insert to authenticated
  with check (
    public.is_admin()
    and invited_by = (select auth.uid())
    and split_part(email, '@', 2) = public.allowed_email_domain()
  );
create policy "admins remove invites" on public.user_invites
  for delete to authenticated using (public.is_admin());

-- New accounts pick up anything an admin set for them in advance.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv public.user_invites;
begin
  select * into inv from public.user_invites where email = lower(new.email);

  insert into public.profiles (id, email, name, avatar_url, team, role, is_admin)
  values (
    new.id,
    lower(new.email),
    coalesce(nullif(inv.name, ''), new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'),
    inv.team,
    inv.role,
    coalesce(inv.make_admin, false)
  )
  on conflict (id) do nothing;

  if inv.email is not null then
    update public.user_invites set accepted_at = now() where email = inv.email;
  end if;
  return new;
end;
$$;

-- ---------- admin functions ----------

-- Everyone, with what they've been doing. Admins only.
create or replace function public.admin_list_users()
returns table (
  id uuid, email text, name text, avatar_url text, team text, role text,
  is_admin boolean, is_active boolean, deactivated_reason text,
  joined_at timestamptz, last_sign_in_at timestamptz, last_active_at timestamptz,
  tools_built bigint, tools_used bigint, comments bigint, wishes bigint, upvotes bigint, views_30d bigint
)
language plpgsql
stable
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  return query
  select
    p.id, p.email, p.name, p.avatar_url, p.team, p.role,
    p.is_admin, p.is_active, p.deactivated_reason,
    p.created_at, u.last_sign_in_at,
    greatest(
      u.last_sign_in_at,
      (select max(e.created_at) from public.events e where e.user_id = p.id),
      (select max(c.created_at) from public.comments c where c.author_id = p.id),
      (select max(t.updated_at) from public.tools t join public.tool_builders b on b.tool_id = t.id where b.profile_id = p.id)
    ),
    (select count(*) from public.tool_builders b where b.profile_id = p.id),
    (select count(*) from public.uses x where x.user_id = p.id),
    (select count(*) from public.comments c where c.author_id = p.id and c.deleted_at is null),
    (select count(*) from public.requests r where r.requested_by = p.id),
    (select count(*) from public.upvotes v where v.user_id = p.id),
    (select count(*) from public.events e where e.user_id = p.id and e.created_at > now() - interval '30 days')
  from public.profiles p
  left join auth.users u on u.id = p.id
  order by p.is_active desc, p.name;
end;
$$;

-- Edit someone's name / team / role.
create or replace function public.admin_update_user(p_id uuid, p_name text, p_team text, p_role text)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  update public.profiles
    set name = coalesce(nullif(trim(p_name), ''), name),
        team = nullif(trim(p_team), ''),
        role = nullif(trim(p_role), '')
    where id = p_id;
  if not found then raise exception 'user not found'; end if;
end;
$$;

-- Switch someone off (or back on). Off = can't sign in, and RLS hides everything from them.
-- Their tools stay visible to everyone else.
create or replace function public.admin_set_user_active(p_id uuid, p_active boolean, p_reason text default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  if p_id = auth.uid() then
    raise exception 'You cannot deactivate yourself';
  end if;
  update public.profiles
    set is_active = p_active,
        deactivated_at = case when p_active then null else now() end,
        deactivated_reason = case when p_active then null else nullif(trim(p_reason), '') end,
        is_admin = case when p_active then is_admin else false end
    where id = p_id;
  if not found then raise exception 'user not found'; end if;
  update auth.users
    set banned_until = case when p_active then null else 'infinity'::timestamptz end
    where id = p_id;
  if not p_active then
    -- end their current sessions
    delete from auth.refresh_tokens where user_id = p_id::text;
    delete from auth.sessions where user_id = p_id;
  end if;
end;
$$;

-- Delete someone for good. Tools they own must go to someone else first (pass p_transfer_to);
-- their comments, wishes, upvotes and notifications are deleted with them.
create or replace function public.admin_delete_user(p_id uuid, p_transfer_to uuid default null)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.assert_admin();
  if p_id = auth.uid() then
    raise exception 'You cannot delete yourself';
  end if;
  if exists (select 1 from public.tools where owner_id = p_id) then
    if p_transfer_to is null then
      raise exception 'This person owns tools. Pick someone to hand them to first.';
    end if;
    if p_transfer_to = p_id or not exists (select 1 from public.profiles where id = p_transfer_to and is_active) then
      raise exception 'Pick an active person to receive their tools';
    end if;
    update public.tools set owner_id = p_transfer_to where owner_id = p_id;
  end if;
  delete from public.user_invites where email = (select email from public.profiles where id = p_id);
  delete from auth.users where id = p_id;  -- cascades to profiles and their rows
  if not found then raise exception 'user not found'; end if;
end;
$$;

revoke execute on function
  public.admin_list_users(),
  public.admin_update_user(uuid, text, text, text),
  public.admin_set_user_active(uuid, boolean, text),
  public.admin_delete_user(uuid, uuid)
from public, anon;
grant execute on function
  public.admin_list_users(),
  public.admin_update_user(uuid, text, text, text),
  public.admin_set_user_active(uuid, boolean, text),
  public.admin_delete_user(uuid, uuid)
to authenticated;

-- Profiles' own update grant must not let people re-activate themselves.
revoke update on public.profiles from authenticated;
grant update (name, avatar_url, team, role, bio, slack_handle) on public.profiles to authenticated;
