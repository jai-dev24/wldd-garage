-- PUBLIC DEMO ONLY. Run this on the separate demo database after the migrations and the seed.
-- Never run it on the real company database: it lets anonymous guests in.
--
-- What it changes:
--   * Supabase anonymous sign-ins ("guests") count as members, so the demo needs no login.
--   * Guests get a profile named "Guest ABCD".
--   * Guests can't upload files.
--   * Every night everything guests did is wiped, so the demo always looks the same.

-- Guests (anonymous users) are let through the domain lock.
create or replace function public.enforce_email_domain()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.is_anonymous then
    return new;
  end if;
  if new.email is null
     or lower(split_part(new.email, '@', 2)) <> public.allowed_email_domain() then
    raise exception 'Only @% accounts can sign in', public.allowed_email_domain()
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create or replace function public.is_member()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select (
      coalesce(lower(auth.jwt() ->> 'email'), '') like ('%@' || public.allowed_email_domain())
      or coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
    )
    and not exists (select 1 from public.profiles p where p.id = auth.uid() and not p.is_active)
$$;

create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  inv public.user_invites;
  tag text := upper(left(replace(new.id::text, '-', ''), 4));
begin
  if new.is_anonymous then
    insert into public.profiles (id, email, name, team, role, bio)
    values (new.id, 'guest-' || lower(tag) || '-' || left(md5(new.id::text), 6) || '@guest.invalid',
            'Guest ' || tag, 'Visitors', 'Trying the demo', 'Just looking around.')
    on conflict (id) do nothing;
    return new;
  end if;

  select * into inv from public.user_invites where email = lower(new.email);
  insert into public.profiles (id, email, name, avatar_url, team, role, is_admin)
  values (
    new.id,
    lower(new.email),
    coalesce(nullif(inv.name, ''), new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture'),
    inv.team, inv.role, coalesce(inv.make_admin, false)
  )
  on conflict (id) do nothing;
  if inv.email is not null then
    update public.user_invites set accepted_at = now() where email = inv.email;
  end if;
  return new;
end;
$$;

-- No uploads from guests.
drop policy if exists "members upload to own folder" on storage.objects;
create policy "members upload to own folder"
  on storage.objects for insert to authenticated
  with check (
    bucket_id in ('screenshots', 'flows', 'guides')
    and public.is_member()
    and not coalesce((auth.jwt() ->> 'is_anonymous')::boolean, false)
    and (storage.foldername(name))[1] = (select auth.uid())::text
  );

-- Nightly reset: remove guests (and with them their tools, comments, votes, wishes, notifications),
-- and put wishes they had picked up back on the board.
-- Snapshot of the seeded wishes, so the reset can put them back exactly.
drop table if exists public.demo_request_snapshot;
create table public.demo_request_snapshot as
  select id, status, claimed_by, claimed_at, linked_tool_id from public.requests;
alter table public.demo_request_snapshot enable row level security;  -- no policies: nobody reads it via the API
revoke all on public.demo_request_snapshot from anon, authenticated;

-- When the demo data was last "made fresh". The reset moves every date forward by the time since,
-- so "New this week", "Building now" and view counts never go stale.
drop table if exists public.demo_clock;
create table public.demo_clock (seeded_at timestamptz not null);
insert into public.demo_clock values (now());
alter table public.demo_clock enable row level security;
revoke all on public.demo_clock from anon, authenticated;

create or replace function public.demo_reset()
returns void
language plpgsql
security definer
set search_path = ''
as $$
declare
  d interval;
begin
  -- 1. Everything guests did goes (their profiles cascade to tools, comments, votes, wishes, notifications).
  delete from auth.users where is_anonymous;

  -- 2. Seeded wishes back to how they started.
  alter table public.requests disable trigger user;
  update public.requests r
    set status = s.status, claimed_by = s.claimed_by, claimed_at = s.claimed_at, linked_tool_id = s.linked_tool_id
    from public.demo_request_snapshot s
    where s.id = r.id;

  -- 3. Move all dates forward so the demo always looks recent.
  select now() - seeded_at into d from public.demo_clock;
  alter table public.tools disable trigger user;
  update public.tools set created_at = created_at + d, updated_at = updated_at + d,
    last_activity_at = last_activity_at + d, last_commit_at = last_commit_at + d,
    readme_fetched_at = readme_fetched_at + d;
  alter table public.tools enable trigger user;
  update public.requests set created_at = created_at + d, updated_at = updated_at + d, claimed_at = claimed_at + d;
  alter table public.requests enable trigger user;
  update public.demo_request_snapshot set claimed_at = claimed_at + d;
  update public.comments set created_at = created_at + d, edited_at = edited_at + d;
  update public.upvotes set created_at = created_at + d;
  update public.uses set created_at = created_at + d;
  update public.request_votes set created_at = created_at + d;
  update public.events set created_at = created_at + d;
  update public.notifications set created_at = created_at + d, read_at = read_at + d;
  update public.profiles set created_at = created_at + d;
  update public.demo_clock set seeded_at = now();
end;
$$;
revoke execute on function public.demo_reset() from public, anon, authenticated;

create extension if not exists pg_cron;
select cron.unschedule('demo-nightly-reset') where exists (select 1 from cron.job where jobname = 'demo-nightly-reset');
-- 21:30 UTC = 03:00 in India
select cron.schedule('demo-nightly-reset', '30 21 * * *', 'select public.demo_reset()');
