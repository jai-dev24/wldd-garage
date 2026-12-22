-- The Shed: extensions, shared helpers and the email-domain constant.

create extension if not exists pg_trgm with schema extensions;

-- The single place the allowed sign-in domain lives in the database.
-- Keep in sync with ALLOWED_EMAIL_DOMAIN in the app's env.
create or replace function public.allowed_email_domain()
returns text
language sql
immutable
set search_path = ''
as $$ select 'example.com'::text $$;

-- Generic updated_at trigger.
create or replace function public.set_updated_at()
returns trigger
language plpgsql
set search_path = ''
as $$
begin
  new.updated_at := now();
  return new;
end;
$$;

-- array_to_string is only STABLE, generated columns need IMMUTABLE.
create or replace function public.immutable_array_to_string(arr text[], sep text)
returns text
language sql
immutable
parallel safe
set search_path = ''
as $$ select coalesce(pg_catalog.array_to_string(arr, sep), '') $$;
