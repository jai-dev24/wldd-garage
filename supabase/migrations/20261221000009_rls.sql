-- Row Level Security for every table, plus grants.
-- anon gets nothing; authenticated users must also have a company email (is_member()).

alter table public.profiles      enable row level security;
alter table public.tools         enable row level security;
alter table public.tool_builders enable row level security;
alter table public.upvotes       enable row level security;
alter table public.uses          enable row level security;
alter table public.comments      enable row level security;
alter table public.events        enable row level security;
alter table public.requests      enable row level security;
alter table public.request_votes enable row level security;
alter table public.flags         enable row level security;

-- ---------- grants ----------
revoke all on all tables in schema public from anon;
revoke all on all functions in schema public from anon, public;
revoke all on all sequences in schema public from anon;
alter default privileges in schema public revoke all on tables from anon;
alter default privileges in schema public revoke all on functions from anon, public;

grant select on all tables in schema public to authenticated;
grant execute on all functions in schema public to authenticated;

-- Column-level update grants: users can never write is_admin, owner_id, is_hidden, etc. directly.
revoke insert, update, delete on public.profiles from authenticated;
grant update (name, avatar_url, team, role, bio, slack_handle) on public.profiles to authenticated;

revoke update on public.tools from authenticated;
grant insert, delete on public.tools to authenticated;
grant update (
  slug, name, tagline, description, type, category, tags, status, live_url, repo_url,
  readme_cache, readme_fetched_at, repo_stars, last_commit_at, demo_video_url, embed_html,
  flow_file_path, flow_text, workflow_kind, setup_steps, access_notes, useful_for,
  problem_solved, screenshot_paths, forked_from_id, secret_warnings
) on public.tools to authenticated;

grant insert, delete on public.tool_builders, public.upvotes, public.uses, public.request_votes to authenticated;

revoke update on public.comments from authenticated;
grant insert on public.comments to authenticated;
grant update (body, edited_at, deleted_at) on public.comments to authenticated;

revoke insert, update, delete on public.events from authenticated;   -- via log_tool_event() only

grant insert on public.requests to authenticated;
revoke update on public.requests from authenticated;
grant update (title, description, status) on public.requests to authenticated;
grant delete on public.requests to authenticated;

grant insert on public.flags to authenticated;
revoke update, delete on public.flags from authenticated;            -- via resolve_flag() only

-- Helpers the policies call must stay executable.
grant execute on function public.is_member(), public.is_admin(), public.allowed_email_domain(),
  public.is_tool_builder(uuid), public.is_tool_owner(uuid), public.can_see_tool(uuid) to authenticated;
-- Trigger-only functions should not be callable over the API.
revoke execute on function public.handle_new_user(), public.enforce_email_domain(),
  public.add_owner_as_builder(), public.bump_tool_activity(), public.set_updated_at() from authenticated;

-- ---------- profiles ----------
create policy "members read profiles" on public.profiles
  for select to authenticated using (public.is_member());
create policy "users update own profile" on public.profiles
  for update to authenticated
  using (id = (select auth.uid()) and public.is_member())
  with check (id = (select auth.uid()));

-- ---------- tools ----------
create policy "members read visible tools" on public.tools
  for select to authenticated
  using (public.is_member() and (not is_hidden or owner_id = (select auth.uid()) or public.is_tool_builder(id) or public.is_admin()));
create policy "members create own tools" on public.tools
  for insert to authenticated
  with check (public.is_member() and owner_id = (select auth.uid()) and not is_hidden);
create policy "builders and admins update tools" on public.tools
  for update to authenticated
  using (public.is_member() and (public.is_tool_builder(id) or public.is_admin()))
  with check (public.is_member() and (public.is_tool_builder(id) or public.is_admin()));
create policy "owners and admins delete tools" on public.tools
  for delete to authenticated
  using (owner_id = (select auth.uid()) or public.is_admin());

-- ---------- tool_builders ----------
create policy "members read builders" on public.tool_builders
  for select to authenticated using (public.is_member() and public.can_see_tool(tool_id));
create policy "owners add builders" on public.tool_builders
  for insert to authenticated
  with check (public.is_member() and (public.is_tool_owner(tool_id) or public.is_admin()));
create policy "owners remove builders, builders leave" on public.tool_builders
  for delete to authenticated
  using (
    (public.is_tool_owner(tool_id) or public.is_admin() or profile_id = (select auth.uid()))
    and not exists (select 1 from public.tools t where t.id = tool_id and t.owner_id = profile_id)
  );

-- ---------- upvotes / uses ----------
create policy "members read upvotes" on public.upvotes
  for select to authenticated using (public.is_member());
create policy "members upvote" on public.upvotes
  for insert to authenticated with check (public.is_member() and user_id = (select auth.uid()) and public.can_see_tool(tool_id));
create policy "members remove own upvote" on public.upvotes
  for delete to authenticated using (user_id = (select auth.uid()));

create policy "members read uses" on public.uses
  for select to authenticated using (public.is_member());
create policy "members mark use" on public.uses
  for insert to authenticated with check (public.is_member() and user_id = (select auth.uid()) and public.can_see_tool(tool_id));
create policy "members remove own use" on public.uses
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- comments ----------
create policy "members read comments" on public.comments
  for select to authenticated using (public.is_member() and public.can_see_tool(tool_id));
create policy "members comment" on public.comments
  for insert to authenticated
  with check (public.is_member() and author_id = (select auth.uid()) and public.can_see_tool(tool_id) and deleted_at is null and edited_at is null);
create policy "authors and admins edit comments" on public.comments
  for update to authenticated
  using (author_id = (select auth.uid()) or public.is_admin())
  with check (author_id = (select auth.uid()) or public.is_admin());

-- ---------- events ----------
create policy "admins read events" on public.events
  for select to authenticated using (public.is_admin());

-- ---------- requests ----------
create policy "members read requests" on public.requests
  for select to authenticated using (public.is_member());
create policy "members post requests" on public.requests
  for insert to authenticated
  with check (public.is_member() and requested_by = (select auth.uid()) and status = 'open' and claimed_by is null and linked_tool_id is null);
create policy "requester and admins edit requests" on public.requests
  for update to authenticated
  using (requested_by = (select auth.uid()) or public.is_admin())
  with check (requested_by = (select auth.uid()) or public.is_admin());
create policy "requester and admins delete requests" on public.requests
  for delete to authenticated
  using (requested_by = (select auth.uid()) or public.is_admin());

create policy "members read request votes" on public.request_votes
  for select to authenticated using (public.is_member());
create policy "members vote requests" on public.request_votes
  for insert to authenticated with check (public.is_member() and user_id = (select auth.uid()));
create policy "members unvote requests" on public.request_votes
  for delete to authenticated using (user_id = (select auth.uid()));

-- ---------- flags ----------
create policy "reporters and admins read flags" on public.flags
  for select to authenticated using (reporter_id = (select auth.uid()) or public.is_admin());
create policy "members flag tools" on public.flags
  for insert to authenticated
  with check (public.is_member() and reporter_id = (select auth.uid()) and resolved_at is null and resolved_by is null);
