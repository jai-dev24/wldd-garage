-- Aggregates, card view and search.

-- Counts are computed with definer rights so that everyone sees the same numbers
-- (events are otherwise admin-only). Only members get rows.
create or replace function public.tool_stats()
returns table (
  tool_id       uuid,
  upvote_count  integer,
  use_count     integer,
  comment_count integer,
  views_7d      integer,
  opens_30d     integer
)
language sql
stable
security definer
set search_path = ''
as $$
  select
    t.id,
    (select count(*) from public.upvotes u where u.tool_id = t.id)::int,
    (select count(*) from public.uses u where u.tool_id = t.id)::int,
    (select count(*) from public.comments c where c.tool_id = t.id and c.deleted_at is null)::int,
    (select count(*) from public.events e where e.tool_id = t.id and e.type = 'view' and e.created_at > now() - interval '7 days')::int,
    (select count(*) from public.events e where e.tool_id = t.id and e.type in ('open', 'run') and e.created_at > now() - interval '30 days')::int
  from public.tools t
  where public.is_member()
$$;

-- Everything a tool card needs in one query. security_invoker = tools RLS applies.
create view public.tool_cards
with (security_invoker = true) as
select
  t.id, t.slug, t.name, t.tagline, t.type, t.category, t.tags, t.status,
  t.live_url, t.repo_url, t.repo_stars, t.last_commit_at, t.screenshot_paths,
  t.owner_id, t.is_hidden, t.created_at, t.updated_at, t.last_activity_at, t.search,
  p.name       as owner_name,
  p.avatar_url as owner_avatar,
  coalesce(s.upvote_count, 0)  as upvote_count,
  coalesce(s.use_count, 0)     as use_count,
  coalesce(s.comment_count, 0) as comment_count,
  coalesce(s.views_7d, 0)      as views_7d,
  coalesce(s.opens_30d, 0)     as opens_30d,
  (coalesce(s.use_count, 0) * 5 + coalesce(s.upvote_count, 0) * 2 + coalesce(s.opens_30d, 0) + coalesce(s.views_7d, 0)) as popularity
from public.tools t
join public.profiles p on p.id = t.owner_id
left join public.tool_stats() s on s.tool_id = t.id;

-- Search used by the home page now and by the v2 MCP server later.
-- Prefix-matches every word ("thumb gen" finds "Thumbnail Generator"), falls back to trigram on the name.
create or replace function public.search_tools(
  q          text default null,
  p_category text default null,
  p_status   text default null,
  p_limit    integer default 60
)
returns setof public.tool_cards
language plpgsql
stable
set search_path = ''
as $$
declare
  tsq tsquery;
  clean text := nullif(trim(regexp_replace(coalesce(q, ''), '[^[:alnum:][:space:]-]', ' ', 'g')), '');
begin
  if clean is not null then
    select to_tsquery('simple', string_agg(w || ':*', ' & '))
      into tsq
      from regexp_split_to_table(lower(clean), '\s+') as w
      where w <> '';
  end if;

  return query
    select c.*
    from public.tool_cards c
    where (p_category is null or c.category = p_category)
      and (p_status is null or c.status = p_status)
      and (p_status is not null or c.status <> 'archived' or clean is not null)
      and not c.is_hidden
      and (
        clean is null
        or c.search @@ tsq
        or extensions.similarity(c.name, clean) > 0.3
        or exists (select 1 from unnest(c.tags) tag where tag ilike clean || '%')
      )
    order by
      case when clean is null then 0
           else ts_rank(c.search, tsq) + extensions.similarity(c.name, clean) end desc,
      c.popularity desc,
      c.created_at desc
    limit least(greatest(p_limit, 1), 200);
end;
$$;
