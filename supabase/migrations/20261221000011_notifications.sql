-- Builder inbox: notifications created by triggers when someone comments on, uses or upvotes
-- your tool, replies to you, adds you as a builder, or picks up / finishes your wish.
-- Users can only read and mark their own; nobody inserts directly.

create table public.notifications (
  id           bigint generated always as identity primary key,
  recipient_id uuid not null references public.profiles (id) on delete cascade,
  actor_id     uuid references public.profiles (id) on delete cascade,
  kind         text not null check (kind in (
                 'comment', 'reply', 'use', 'upvote', 'builder_added',
                 'wish_claimed', 'wish_done', 'wish_voted')),
  tool_id      uuid references public.tools (id) on delete cascade,
  request_id   uuid references public.requests (id) on delete cascade,
  comment_id   uuid references public.comments (id) on delete cascade,
  created_at   timestamptz not null default now(),
  read_at      timestamptz
);
create index notifications_recipient_idx on public.notifications (recipient_id, created_at desc);
create index notifications_unread_idx on public.notifications (recipient_id) where read_at is null;

alter table public.notifications enable row level security;

revoke all on public.notifications from anon, authenticated;
grant select, delete on public.notifications to authenticated;
grant update (read_at) on public.notifications to authenticated;

create policy "read own notifications" on public.notifications
  for select to authenticated using (recipient_id = (select auth.uid()));
create policy "mark own notifications" on public.notifications
  for update to authenticated
  using (recipient_id = (select auth.uid()))
  with check (recipient_id = (select auth.uid()));
create policy "clear own notifications" on public.notifications
  for delete to authenticated using (recipient_id = (select auth.uid()));

-- One place that decides whether to notify. Skips self-notifications, and the same
-- actor/kind/target within a day (so toggling an upvote doesn't spam the builder).
create or replace function public.notify(
  p_recipient uuid, p_actor uuid, p_kind text,
  p_tool uuid default null, p_request uuid default null, p_comment uuid default null
)
returns void
language plpgsql
security definer
set search_path = ''
as $$
begin
  if p_recipient is null or p_recipient is not distinct from p_actor then
    return;
  end if;
  if p_kind in ('use', 'upvote', 'wish_voted') and exists (
    select 1 from public.notifications n
    where n.recipient_id = p_recipient and n.actor_id is not distinct from p_actor and n.kind = p_kind
      and n.tool_id is not distinct from p_tool and n.request_id is not distinct from p_request
      and n.created_at > now() - interval '1 day'
  ) then
    return;
  end if;
  insert into public.notifications (recipient_id, actor_id, kind, tool_id, request_id, comment_id)
  values (p_recipient, p_actor, p_kind, p_tool, p_request, p_comment);
end;
$$;

-- Everyone who builds a tool hears about comments, uses and upvotes on it.
create or replace function public.notify_tool_builders()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  b record;
  v_actor uuid;
  v_kind text;
  v_comment uuid;
  v_parent_author uuid;
begin
  if tg_table_name = 'comments' then
    v_actor := new.author_id;
    v_comment := new.id;
    v_kind := 'comment';
    if new.parent_id is not null then
      select author_id into v_parent_author from public.comments where id = new.parent_id;
      perform public.notify(v_parent_author, v_actor, 'reply', new.tool_id, null, v_comment);
    end if;
  else
    v_actor := new.user_id;
    v_kind := case tg_table_name when 'uses' then 'use' else 'upvote' end;
  end if;

  for b in select profile_id from public.tool_builders where tool_id = new.tool_id loop
    -- the parent author already got a 'reply'
    if v_parent_author is null or b.profile_id <> v_parent_author then
      perform public.notify(b.profile_id, v_actor, v_kind, new.tool_id, null, v_comment);
    end if;
  end loop;
  return null;
end;
$$;

create trigger comments_notify after insert on public.comments
  for each row execute function public.notify_tool_builders();
create trigger uses_notify after insert on public.uses
  for each row execute function public.notify_tool_builders();
create trigger upvotes_notify after insert on public.upvotes
  for each row execute function public.notify_tool_builders();

-- "X added you as a builder on Y"
create or replace function public.notify_builder_added()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.notify(new.profile_id, auth.uid(), 'builder_added', new.tool_id);
  return null;
end;
$$;

create trigger tool_builders_notify after insert on public.tool_builders
  for each row execute function public.notify_builder_added();

-- Wishes: the requester hears when someone picks it up; requester and voters hear when it's done.
create or replace function public.notify_wish_change()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
declare
  v record;
begin
  if new.claimed_by is not null and old.claimed_by is distinct from new.claimed_by and new.status = 'claimed' then
    perform public.notify(new.requested_by, new.claimed_by, 'wish_claimed', null, new.id);
  end if;
  if new.status = 'done' and old.status <> 'done' then
    perform public.notify(new.requested_by, coalesce(auth.uid(), new.claimed_by), 'wish_done', new.linked_tool_id, new.id);
    for v in select user_id from public.request_votes where request_id = new.id loop
      if v.user_id <> new.requested_by then
        perform public.notify(v.user_id, coalesce(auth.uid(), new.claimed_by), 'wish_done', new.linked_tool_id, new.id);
      end if;
    end loop;
  end if;
  return null;
end;
$$;

create trigger requests_notify after update on public.requests
  for each row execute function public.notify_wish_change();

-- "+1 on your wish"
create or replace function public.notify_wish_vote()
returns trigger
language plpgsql
security definer
set search_path = ''
as $$
begin
  perform public.notify(
    (select requested_by from public.requests where id = new.request_id), new.user_id, 'wish_voted', null, new.request_id);
  return null;
end;
$$;

create trigger request_votes_notify after insert on public.request_votes
  for each row execute function public.notify_wish_vote();

-- Trigger functions and notify() are internal: nobody calls them over the API.
revoke execute on function
  public.notify(uuid, uuid, text, uuid, uuid, uuid),
  public.notify_tool_builders(),
  public.notify_builder_added(),
  public.notify_wish_change(),
  public.notify_wish_vote()
from public, anon, authenticated;
