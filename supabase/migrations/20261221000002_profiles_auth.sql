-- Profiles + domain lock on auth.users.

create table public.profiles (
  id           uuid primary key references auth.users (id) on delete cascade,
  name         text not null default '' check (char_length(name) <= 80),
  email        text not null unique,
  avatar_url   text,
  team         text check (char_length(team) <= 60),
  role         text check (char_length(role) <= 80),
  bio          text check (char_length(bio) <= 1000),
  slack_handle text check (char_length(slack_handle) <= 60), -- v2: Slack mentions
  is_admin     boolean not null default false,
  created_at   timestamptz not null default now(),
  updated_at   timestamptz not null default now()
);

create trigger profiles_set_updated_at
  before update on public.profiles
  for each row execute function public.set_updated_at();

-- Hard domain lock: nobody outside the company domain can get an auth.users row,
-- even by calling the Supabase Auth API directly.
create or replace function public.enforce_email_domain()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  if new.email is null
     or lower(split_part(new.email, '@', 2)) <> public.allowed_email_domain() then
    raise exception 'Only @% accounts can sign in to The Shed', public.allowed_email_domain()
      using errcode = '42501';
  end if;
  return new;
end;
$$;

create trigger enforce_email_domain
  before insert or update of email on auth.users
  for each row execute function public.enforce_email_domain();

-- Create a profile for every new user from their Google metadata.
create or replace function public.handle_new_user()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  insert into public.profiles (id, email, name, avatar_url)
  values (
    new.id,
    lower(new.email),
    coalesce(new.raw_user_meta_data ->> 'full_name', new.raw_user_meta_data ->> 'name', split_part(new.email, '@', 1)),
    coalesce(new.raw_user_meta_data ->> 'avatar_url', new.raw_user_meta_data ->> 'picture')
  )
  on conflict (id) do nothing;
  return new;
end;
$$;

create trigger on_auth_user_created
  after insert on auth.users
  for each row execute function public.handle_new_user();

-- Auth helpers used by RLS. SECURITY DEFINER avoids policy recursion.
create or replace function public.is_member()
returns boolean
language sql
stable
set search_path = ''
as $$
  select coalesce(lower(auth.jwt() ->> 'email'), '') like ('%@' || public.allowed_email_domain())
$$;

create or replace function public.is_admin()
returns boolean
language sql
stable
security definer
set search_path = ''
as $$
  select exists (
    select 1 from public.profiles p
    where p.id = auth.uid() and p.is_admin
  )
$$;
